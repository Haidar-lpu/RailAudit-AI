import crypto from 'crypto';
import prisma from './prisma.js';
import { hashPassword, deleteUserSessions } from './auth.js';
import { sendPasswordResetEmail, sendPasswordChangedConfirmationEmail } from './email.js';

export const OTP_EXPIRY_MINUTES = 10;
export const MAX_OTP_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Generate a cryptographically secure 6-digit numeric OTP.
 * Uses crypto.randomInt(100000, 1000000) for uniform, unbiased distribution.
 * @returns {string} 6-digit OTP string
 */
export function generateSecureOTP() {
  const code = crypto.randomInt(100000, 1000000);
  return code.toString();
}

/**
 * Hash an OTP using SHA-256 for fast cryptographic matching and secure persistence.
 * @param {string} otp
 * @returns {string} hex digest
 */
export function hashOTP(otp) {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

/**
 * Generate a random reset authorization token after OTP verification.
 * @returns {string}
 */
export function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Initiates a password reset request:
 * - Checks if user exists (without revealing existence to caller)
 * - Checks cooldown rate limit (60s)
 * - Invalidates all existing active OTPs for the user
 * - Stores hashed OTP with 10-minute expiry
 * - Sends email with plain OTP via Nodemailer/Gmail SMTP
 *
 * @param {string} email
 * @returns {Promise<{ success: boolean, cooldownRemaining?: number }>}
 */
export async function requestPasswordResetOTP(email) {
  const normalizedEmail = email.toLowerCase().trim();

  // Find user by email across all roles (Passenger, Admin, Auditor)
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, fullName: true, email: true, status: true },
  });

  // If user does not exist or is inactive, return silently to prevent email enumeration
  if (!user || user.status !== 'ACTIVE') {
    return { success: true };
  }

  // Check cooldown: Has an OTP been created within the last 60 seconds?
  const recentOtp = await prisma.passwordResetToken.findFirst({
    where: {
      userId: user.id,
      createdAt: {
        gte: new Date(Date.now() - RESEND_COOLDOWN_SECONDS * 1000),
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recentOtp) {
    const elapsedSeconds = Math.floor((Date.now() - new Date(recentOtp.createdAt).getTime()) / 1000);
    const cooldownRemaining = Math.max(1, RESEND_COOLDOWN_SECONDS - elapsedSeconds);
    return {
      success: false,
      cooldownRemaining,
      error: `Please wait ${cooldownRemaining} seconds before requesting a new code.`,
    };
  }

  // Invalidate any previous unverified OTPs for this user
  await prisma.passwordResetToken.deleteMany({
    where: {
      userId: user.id,
      usedAt: null,
    },
  });

  // Generate 6-digit OTP
  const plainOtp = generateSecureOTP();
  const hashedOtp = hashOTP(plainOtp);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Save hashed OTP to database
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      email: normalizedEmail,
      otpHash: hashedOtp,
      expiresAt,
    },
  });

  // Send email (asynchronously or awaited)
  try {
    await sendPasswordResetEmail({
      to: user.email,
      userName: user.fullName,
      otp: plainOtp,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
    });
  } catch (err) {
    console.error('Failed to dispatch password reset email:', err.message);
    throw new Error('Could not deliver verification email. Please try again later.');
  }

  return { success: true };
}

/**
 * Verifies a 6-digit OTP for a given email address.
 * - Increments attempts counter
 * - Checks max attempts (5)
 * - Checks expiry (10 min)
 * - Upon success, marks verifiedAt and issues a single-use resetToken
 *
 * @param {string} email
 * @param {string} otp
 * @returns {Promise<{ success: boolean, resetToken?: string, error?: string }>}
 */
export async function verifyPasswordResetOTP(email, otp) {
  const normalizedEmail = email.toLowerCase().trim();
  const trimmedOtp = otp ? otp.trim() : '';

  if (!trimmedOtp || trimmedOtp.length !== 6) {
    return { success: false, error: 'Please enter a valid 6-digit verification code.' };
  }

  // Find the latest active OTP for this email
  const tokenRecord = await prisma.passwordResetToken.findFirst({
    where: {
      email: normalizedEmail,
      usedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!tokenRecord) {
    return { success: false, error: 'No active password reset request found. Please request a new code.' };
  }

  // Check attempt limit
  if (tokenRecord.attempts >= MAX_OTP_ATTEMPTS) {
    // Invalidate the token due to brute-force detection
    await prisma.passwordResetToken.delete({ where: { id: tokenRecord.id } }).catch(() => {});
    return {
      success: false,
      error: 'Maximum verification attempts exceeded. Please request a new verification code.',
    };
  }

  // Check expiration
  if (new Date() > new Date(tokenRecord.expiresAt)) {
    return { success: false, error: 'Verification code has expired. Please request a new one.' };
  }

  // Verify hash
  const inputHash = hashOTP(trimmedOtp);
  if (inputHash !== tokenRecord.otpHash) {
    // Increment attempts
    await prisma.passwordResetToken.update({
      where: { id: tokenRecord.id },
      data: { attempts: { increment: 1 } },
    });

    const remaining = MAX_OTP_ATTEMPTS - (tokenRecord.attempts + 1);
    return {
      success: false,
      error: remaining > 0
        ? `Invalid code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
        : 'Invalid code. Maximum attempts exceeded. Please request a new code.',
    };
  }

  // OTP is valid! Issue a single-use cryptographically random resetToken
  const resetToken = generateResetToken();

  await prisma.passwordResetToken.update({
    where: { id: tokenRecord.id },
    data: {
      verifiedAt: new Date(),
      resetToken,
    },
  });

  return {
    success: true,
    resetToken,
  };
}

/**
 * Resets user password using the verified resetToken.
 * - Confirms resetToken validity and non-usage
 * - Hashes new password with BCrypt
 * - Updates user in database
 * - Marks token as usedAt
 * - Invalidates all active user sessions for immediate security
 * - Sends confirmation email
 *
 * @param {string} resetToken
 * @param {string} newPassword
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function resetPasswordWithToken(resetToken, newPassword) {
  if (!resetToken || typeof resetToken !== 'string') {
    return { success: false, error: 'Invalid or missing reset token.' };
  }

  const tokenRecord = await prisma.passwordResetToken.findUnique({
    where: { resetToken },
    include: { user: true },
  });

  if (!tokenRecord || !tokenRecord.verifiedAt || tokenRecord.usedAt) {
    return { success: false, error: 'Reset session is invalid or has already been used. Please restart.' };
  }

  // Check if token expired (valid within 15 minutes of verification)
  const isExpired = Date.now() - new Date(tokenRecord.verifiedAt).getTime() > 15 * 60 * 1000;
  if (isExpired) {
    return { success: false, error: 'Password reset session has expired. Please request a new code.' };
  }

  // Hash new password
  const newPasswordHash = await hashPassword(newPassword);

  // Update password in transaction
  await prisma.$transaction(async (tx) => {
    // Update user password
    await tx.user.update({
      where: { id: tokenRecord.userId },
      data: { passwordHash: newPasswordHash },
    });

    // Mark token as used
    await tx.passwordResetToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    });

    // Invalidate any other reset tokens for this user
    await tx.passwordResetToken.deleteMany({
      where: {
        userId: tokenRecord.userId,
        id: { not: tokenRecord.id },
      },
    });
  });

  // Invalidate all existing database sessions for this user so old sessions cannot be hijacked
  await deleteUserSessions(tokenRecord.userId);

  // Send confirmation email
  sendPasswordChangedConfirmationEmail({
    to: tokenRecord.user.email,
    userName: tokenRecord.user.fullName,
  }).catch((err) => console.error('Confirmation email error:', err));

  return { success: true };
}
