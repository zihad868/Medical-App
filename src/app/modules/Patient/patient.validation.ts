import { z } from "zod";

const updatePatientProfileValidationSchema = z.object({
  fullName: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  country: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  wallet: z.number().optional(),
});

export const patientValidation = {
  updatePatientProfileValidationSchema,
};
