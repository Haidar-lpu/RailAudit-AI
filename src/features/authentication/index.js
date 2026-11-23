/**
 * Authentication Feature Module
 * Provides Phase 3 authentication and authorization configurations, validation schemas, and role helpers.
 */

export * from '@/lib/validations/auth.js';

export const AUTH_FEATURE_CONFIG = {
  version: '2.0.0',
  phase: 'Phase 3 - Authentication & Authorization',
  roles: ['PASSENGER', 'ADMIN', 'AUDITOR'],
  cookieName: 'railaudit_session',
  sessionDurationDays: 7,
};

export const ROLE_DEFAULT_REDIRECTS = {
  PASSENGER: '/passenger/dashboard',
  ADMIN: '/admin/dashboard',
  AUDITOR: '/auditor/dashboard',
};
