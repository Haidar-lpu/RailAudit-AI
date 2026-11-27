import nodemailer from 'nodemailer';

/**
 * Configure Nodemailer transport with Gmail SMTP or custom SMTP provider.
 */
function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  const isSecure = port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure: isSecure, // true for 465, false for 587
    auth: {
      user,
      pass,
    },
    // Useful for cloud platforms like Vercel with TLS
    tls: {
      rejectUnauthorized: true,
    },
  });
}

/**
 * Sends a password reset OTP email with professional RailAudit AI branding.
 *
 * @param {Object} options
 * @param {string} options.to - Recipient email address
 * @param {string} options.userName - Recipient full name
 * @param {string} options.otp - Plain 6-digit OTP code
 * @param {number} [options.expiresInMinutes=10] - OTP expiration in minutes
 * @returns {Promise<boolean>}
 */
export async function sendPasswordResetEmail({ to, userName, otp, expiresInMinutes = 10 }) {
  const transporter = createTransporter();
  const fromEmail = process.env.EMAIL_FROM || process.env.SMTP_USER || 'no-reply@railaudit.ai';
  const fromName = 'RailAudit AI Security Desk';

  if (!transporter) {
    console.warn(
      '[EMAIL WARNING] SMTP credentials (SMTP_USER / SMTP_PASS) not configured. Cannot dispatch email to:',
      to
    );
    throw new Error('Email service is not configured. Please contact railway system administrator.');
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>RailAudit AI Password Reset</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 32px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
              
              <!-- Brand Header -->
              <tr>
                <td style="background-color: #0f172a; padding: 24px 32px; text-align: left;">
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="vertical-align: middle;">
                        <div style="background-color: #991b1b; color: #ffffff; font-weight: 800; font-size: 16px; width: 36px; height: 36px; line-height: 36px; text-align: center; border-radius: 8px;">
                          RA
                        </div>
                      </td>
                      <td style="padding-left: 12px; vertical-align: middle;">
                        <span style="color: #ffffff; font-size: 18px; font-weight: 700; letter-spacing: -0.02em;">RailAudit AI</span>
                        <div style="color: #94a3b8; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em;">Security & Access Control</div>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Main Content Body -->
              <tr>
                <td style="padding: 32px;">
                  <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0f172a;">Password Reset Verification</h2>
                  
                  <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                    Hello ${userName || 'Passenger'},
                  </p>
                  
                  <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                    We received a request to reset the password for your RailAudit AI account associated with <strong>${to}</strong>. Use the 6-digit One-Time Password (OTP) below to authenticate your request:
                  </p>

                  <!-- OTP Display Box -->
                  <div style="background-color: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 20px; text-align: center; margin-bottom: 24px;">
                    <div style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #0f172a; font-family: monospace;">
                      ${otp}
                    </div>
                    <div style="margin-top: 8px; font-size: 12px; color: #64748b; font-weight: 500;">
                      Valid for ${expiresInMinutes} minutes • Single-use only
                    </div>
                  </div>

                  <!-- Security Warning -->
                  <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; margin-bottom: 24px; border-radius: 0 6px 6px 0;">
                    <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #92400e;">
                      <strong>Security Notice:</strong> If you did not initiate this password reset request, please disregard this email. Your existing password will remain active and secure. Never share this code with anyone, including railway personnel.
                    </p>
                  </div>

                  <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #64748b;">
                    Best regards,<br>
                    <strong>RailAudit AI Security Cell</strong><br>
                    Railway Food Quality Grievance & Audit Platform
                  </p>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
                  <p style="margin: 0; font-size: 11px; color: #94a3b8; line-height: 1.4;">
                    This is an automated system email generated for authentication purposes. Please do not reply directly to this message.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const mailOptions = {
    from: `"${fromName}" <${fromEmail}>`,
    to,
    subject: `RailAudit AI — Password Reset OTP: ${otp}`,
    html: htmlContent,
    text: `Your RailAudit AI password reset OTP is: ${otp}. It expires in ${expiresInMinutes} minutes. If you did not request this, please ignore this email.`,
  };

  await transporter.sendMail(mailOptions);
  return true;
}

/**
 * Sends a password reset confirmation notice after successful password change.
 *
 * @param {Object} options
 * @param {string} options.to
 * @param {string} options.userName
 */
export async function sendPasswordChangedConfirmationEmail({ to, userName }) {
  const transporter = createTransporter();
  const fromEmail = process.env.EMAIL_FROM || process.env.SMTP_USER || 'no-reply@railaudit.ai';
  const fromName = 'RailAudit AI Security Desk';

  if (!transporter) return false;

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"><title>Password Successfully Updated</title></head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding: 32px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 32px;">
              <h2 style="color: #0f172a; font-size: 20px; font-weight: 700; margin-top: 0;">Password Successfully Reset</h2>
              <p style="color: #475569; font-size: 14px; line-height: 1.6;">Hello ${userName || 'Passenger'},</p>
              <p style="color: #475569; font-size: 14px; line-height: 1.6;">
                The password for your RailAudit AI account (<strong>${to}</strong>) was successfully updated. You can now log in with your new password.
              </p>
              <p style="color: #dc2626; font-size: 12px; line-height: 1.5; background-color: #fef2f2; padding: 12px; border-radius: 6px;">
                <strong>Did not make this change?</strong> Please contact the Railway System Administration immediately to secure your account.
              </p>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  try {
    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject: `RailAudit AI — Security Alert: Password Changed`,
      html: htmlContent,
      text: `Hello ${userName || 'Passenger'}, your RailAudit AI account password was successfully reset. If you did not make this change, please contact system administration immediately.`,
    });
    return true;
  } catch (err) {
    console.error('Failed to send password change confirmation:', err);
    return false;
  }
}
