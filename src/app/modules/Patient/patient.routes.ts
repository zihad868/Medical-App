import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "@prisma/client";
import { PatientController } from "./patient.controller";
import { patientValidation } from "./patient.validation";
import { s3Uploader } from "../../../helpars/s3Bucket/fileUploadToS3";

const router = express.Router();

const fileUpload = s3Uploader.single("profilePicture");

router.patch(
  "/profile-update",
  fileUpload,
  auth(),
  // validateRequest(patientValidation.updatePatientProfileValidationSchema),
  PatientController.updatePatientProfile
);

router.get(
  "/profile",
  auth(UserRole.PATIENT),
  PatientController.getPatientProfile
);

router.get(
  "/doctors/popular",
  auth(UserRole.PATIENT),
  PatientController.getPopularDoctors
);

router.get(
  "/clinics/nearest",
  auth(UserRole.PATIENT),
  PatientController.getNearestClinics
);

export const PatientRoutes = router;
