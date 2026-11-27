import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import * as React from 'react';
import { cookies } from 'next/headers';
import prisma from './prisma.js';
import { AuthenticationError, AuthorizationError } from './errors.js';

// Safe request-scoped deduplicator: uses React cache() when available (React Server Components)
// or safely falls back to direct execution in non-RSC contexts.
const requestCache = typeof React.cache === 'function' ? React.cache : (fn) => fn;

export const SESSION_COOKIE_NAME = 'railaudit_session';
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

/**
 * Standard cookie configuration for session persistence.
 */
export function getSessionCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: '/',
  };
}

/**
 * Hash a plain password using bcrypt.
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

/**
 * Verify a plain password against a stored bcrypt hash.
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, hash) {
  if (!password || !hash) return false;
  return bcrypt.compare(password, hash);
}

/**
 * Generate a cryptographically secure random session token.
 * @returns {string}
 */
export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Sanitize a User record for safe serialization (strips passwordHash).
 * @param {Object} user
 * @returns {Object}
 */
export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

/**
 * Create a new database-backed session for a user.
 * @param {string} userId
 * @returns {Promise<{ sessionToken: string, expiresAt: Date, user: Object }>}
 */
export async function createSession(userId) {
  const sessionToken = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  const session = await prisma.session.create({
    data: {
      sessionToken,
      userId,
      expiresAt,
    },
    include: {
      user: true,
    },
  });

  return {
    sessionToken: session.sessionToken,
    expiresAt: session.expiresAt,
    user: sanitizeUser(session.user),
  };
}

/**
 * Validate an active session token against the database.
 * Deletes expired sessions and ensures user is ACTIVE.
 * @param {string} token
 * @returns {Promise<{ sessionToken: string, user: Object } | null>}
 */
export async function validateSession(token) {
  if (!token || typeof token !== 'string') return null;

  try {
    const session = await prisma.session.findUnique({
      where: { sessionToken: token },
      include: { user: true },
    });

    if (!session) return null;

    // Check expiry
    if (new Date() > new Date(session.expiresAt)) {
      await prisma.session.delete({ where: { sessionToken: token } }).catch(() => {});
      return null;
    }

    // Check user active status
    if (!session.user || session.user.status !== 'ACTIVE') {
      return null;
    }

    return {
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
      user: sanitizeUser(session.user),
    };
  } catch (err) {
    console.error('Session validation error:', err);
    return null;
  }
}

/**
 * Invalidate a session by token.
 * @param {string} token
 * @returns {Promise<boolean>}
 */
export async function deleteSession(token) {
  if (!token) return false;
  try {
    await prisma.session.deleteMany({
      where: { sessionToken: token },
    });
    return true;
  } catch (err) {
    console.error('Failed to delete session:', err);
    return false;
  }
}

/**
 * Invalidate all sessions for a specific user (e.g., on password reset or account suspension).
 * @param {string} userId
 * @returns {Promise<boolean>}
 */
export async function deleteUserSessions(userId) {
  if (!userId) return false;
  try {
    await prisma.session.deleteMany({
      where: { userId },
    });
    return true;
  } catch (err) {
    console.error('Failed to delete user sessions:', err);
    return false;
  }
}

/**
 * Server-side helper for Next.js Server Components, Actions, and Route Handlers:
 * Reads session cookie and returns current sanitized user, or null if unauthenticated.
 * Wrapped in requestCache() (React cache) for request-scoped deduplication so layout, page, and subcomponents
 * within the same HTTP request share the database lookup without redundant queries.
 * @returns {Promise<Object | null>}
 */
export const getCurrentUser = requestCache(async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const validated = await validateSession(token);
    return validated ? validated.user : null;
  } catch {
    return null;
  }
});

/**
 * Require an authenticated user in Server Components / Actions / Route Handlers.
 * Throws AuthenticationError if not logged in.
 * @returns {Promise<Object>}
 */
export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthenticationError('Authentication required to access this resource');
  }
  return user;
}

/**
 * Require an authenticated user with a specific role or roles.
 * Throws AuthenticationError or AuthorizationError.
 * @param {string | string[]} allowedRoles
 * @returns {Promise<Object>}
 */
export async function requireRole(allowedRoles) {
  const user = await requireAuth();
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  if (!roles.includes(user.role)) {
    throw new AuthorizationError(`Access denied. Required role: ${roles.join(' or ')}`);
  }

  return user;
}

