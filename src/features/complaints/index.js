/**
 * Complaints Feature Module
 * Provides Phase 4 complaint management configurations, category mappings, and Zod validations.
 */

export * from '@/lib/validations/complaint.js';

export const COMPLAINTS_FEATURE_CONFIG = {
  version: '2.0.0',
  phase: 'Phase 4 — Passenger Complaint Management & Image Uploads',
  maxUploadImages: 5,
  maxUploadSizeBytes: 5 * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
};

export const STATUS_BADGE_VARIANTS = {
  SUBMITTED: { label: 'Submitted', variant: 'primary' },
  UNDER_REVIEW: { label: 'Under Review', variant: 'warning' },
  ASSIGNED: { label: 'Assigned', variant: 'info' },
  UNDER_INVESTIGATION: { label: 'Investigating', variant: 'warning' },
  RESOLVED: { label: 'Resolved', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
};

export const PRIORITY_BADGE_VARIANTS = {
  LOW: { label: 'Low', variant: 'default' },
  MEDIUM: { label: 'Medium', variant: 'info' },
  HIGH: { label: 'High', variant: 'warning' },
  CRITICAL: { label: 'Critical', variant: 'danger' },
};
