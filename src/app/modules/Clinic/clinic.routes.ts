import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "@prisma/client";
import { ClinicController } from "./clinic.controller";
import { clinicValidation } from "./clinic.validation";

const router = express.Router();

router.patch(
  "/profile",
  auth(UserRole.CLINIC),
  validateRequest(clinicValidation.updateClinicProfileValidationSchema),
  ClinicController.updateClinicProfile
);

router.get(
  "/profile",
  auth(UserRole.CLINIC),
  ClinicController.getClinicProfile
);

router.post(
  "/specialists",
  auth(UserRole.CLINIC),
  validateRequest(clinicValidation.createClinicSpecialistValidationSchema),
  ClinicController.createClinicSpecialist
);

router.get(
  "/specialists",
  auth(UserRole.CLINIC),
  ClinicController.getClinicSpecialists
);

router.post(
  "/insurances",
  auth(UserRole.CLINIC),
  validateRequest(clinicValidation.createClinicInsuranceValidationSchema),
  ClinicController.createClinicInsurance
);

router.get(
  "/insurances",
  auth(UserRole.CLINIC),
  ClinicController.getClinicInsurances
);

router.post(
  "/galleries",
  auth(UserRole.CLINIC),
  validateRequest(clinicValidation.createPhotoGalleryValidationSchema),
  ClinicController.createPhotoGallery
);

router.get(
  "/galleries",
  auth(UserRole.CLINIC),
  ClinicController.getPhotoGalleries
);

router.patch(
  "/bookings/status",
  auth(UserRole.CLINIC),
  validateRequest(clinicValidation.updateBookingStatusValidationSchema),
  ClinicController.updateBookingStatus
);

export const ClinicRoutes = router;
