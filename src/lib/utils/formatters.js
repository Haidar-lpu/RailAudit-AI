/**
 * Utility functions for date formatting, strings, and helpers
 */

export function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatShortDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function maskPNR(pnr) {
  if (!pnr || pnr.length !== 10) return pnr || 'N/A';
  return `${pnr.slice(0, 3)}****${pnr.slice(7)}`;
}

