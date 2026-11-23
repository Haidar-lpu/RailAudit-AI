import { z } from 'zod';

export const COMPLAINT_CATEGORIES = [
  'FOOD_CONTAMINATION',
  'SPOILED_FOOD',
  'POOR_HYGIENE',
  'FOOD_QUALITY',
  'PACKAGING_ISSUE',
  'OTHER',
];

export const COMPLAINT_CATEGORY_LABELS = {
  FOOD_CONTAMINATION: 'Foreign Object / Severe Contamination',
  SPOILED_FOOD: 'Spoiled / Stale / Expired Food',
  POOR_HYGIENE: 'Poor Hygiene / Unclean Serving Tray',
  FOOD_QUALITY: 'Substandard Food Quality / Taste',
  PACKAGING_ISSUE: 'Packaging / Broken Seal / Overcharging',
  OTHER: 'Other Food & Catering Issues',
};

export const complaintSubmissionSchema = z.object({
  trainNumber: z
    .string({ required_error: 'Train number is required' })
    .trim()
    .min(1, 'Please enter a train number')
    .max(10, 'Train number cannot exceed 10 characters'),
  trainName: z
    .string()
    .trim()
    .max(100, 'Train name cannot exceed 100 characters')
    .optional()
    .or(z.literal('')),
  pnr: z
    .string()
    .trim()
    .regex(/^(\d{10})?$/, 'PNR must be a 10-digit number if provided')
    .optional()
    .or(z.literal('')),
  journeyDate: z
    .string({ required_error: 'Journey date is required' })
    .trim()
    .min(1, 'Please select journey date')
    .refine((val) => !isNaN(Date.parse(val)), {
      message: 'Invalid journey date format',
    }),
  stationName: z
    .string({ required_error: 'Station or boarding location is required' })
    .trim()
    .min(2, 'Station name must be at least 2 characters')
    .max(100, 'Station name cannot exceed 100 characters'),
  coachNumber: z
    .string()
    .trim()
    .max(10, 'Coach number cannot exceed 10 characters')
    .optional()
    .or(z.literal('')),
  seatNumber: z
    .string()
    .trim()
    .max(10, 'Seat/berth number cannot exceed 10 characters')
    .optional()
    .or(z.literal('')),
  foodItem: z
    .string({ required_error: 'Food item name is required' })
    .trim()
    .min(2, 'Food item name must be at least 2 characters')
    .max(120, 'Food item name cannot exceed 120 characters'),
  category: z.enum(COMPLAINT_CATEGORIES, {
    required_error: 'Please select a complaint category',
    invalid_type_error: 'Invalid complaint category selected',
  }),
  complaintDescription: z
    .string({ required_error: 'Complaint description is required' })
    .trim()
    .min(10, 'Description must be at least 10 characters explaining the issue')
    .max(2000, 'Description cannot exceed 2000 characters'),
  vendorId: z
    .string()
    .trim()
    .optional()
    .or(z.literal('')),
});

