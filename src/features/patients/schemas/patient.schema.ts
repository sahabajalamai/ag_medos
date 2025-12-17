import { z } from 'zod';

// Shared schema (used by both frontend and backend)
export const PatientSchema = z.object({
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'First name must be less than 50 characters'),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name must be less than 50 characters'),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .refine((date) => {
      const parsed = new Date(date);
      return parsed < new Date() && parsed > new Date('1900-01-01');
    }, 'Invalid date of birth'),
  mrn: z.string().regex(/^MRN-\d{8}$/, 'MRN must be in format MRN-12345678'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number')
    .optional()
    .or(z.literal('')),
});

export type PatientFormData = z.infer<typeof PatientSchema>;

// Export for backend validation
export const validatePatient = (data: unknown): PatientFormData => {
  return PatientSchema.parse(data);
};
