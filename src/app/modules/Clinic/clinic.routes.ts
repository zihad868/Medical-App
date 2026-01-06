import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "@prisma/client";
import { ClinicController } from "./clinic.controller";
import { clinicValidation } from "./clinic.validation";
import { s3Uploader } from "../../../helpars/s3Bucket/fileUploadToS3";

const router = express.Router();

const fileUpload = s3Uploader.single("companyLogo");

router.patch(
  "/update-info",
  auth(),
  fileUpload,
  ClinicController.updateClinicProfile
);

router.get(
  "/info",
  auth(),
  ClinicController.getClinicProfile
);

router.post(
  "/specialists",
  auth(),
  ClinicController.createClinicSpecialist
);

router.get(
  "/specialists",
  auth(),
  ClinicController.getClinicSpecialists
);

router.post(
  "/insurances",
  auth(),
  validateRequest(clinicValidation.createClinicInsuranceValidationSchema),
  ClinicController.createClinicInsurance
);

router.get(
  "/insurances",
  auth(),
  ClinicController.getClinicInsurances
);

router.post(
  "/galleries",
  auth(),
  validateRequest(clinicValidation.createPhotoGalleryValidationSchema),
  ClinicController.createPhotoGallery
);

router.get(
  "/galleries",
  auth(),
  ClinicController.getPhotoGalleries
);

router.patch(
  "/bookings/status",
  auth(),
  validateRequest(clinicValidation.updateBookingStatusValidationSchema),
  ClinicController.updateBookingStatus
);

export const ClinicRoutes = router;
