import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "@prisma/client";
import { DoctorController } from "./doctor.controller";
import { doctorValidation } from "./doctor.validation";

const router = express.Router();

import { s3Uploader } from "../../../helpars/s3Bucket/fileUploadToS3";

const fileUpload = s3Uploader.single("profilePicture");
const insuranceFileUpload = s3Uploader.single("image");

router.patch(
  "/profile-update",
  auth(UserRole.DOCTOR),
  fileUpload,
  // validateRequest(doctorValidation.updateDoctorProfileValidationSchema),
  DoctorController.updateDoctorProfile
);

router.get(
  "/profile",
  auth(UserRole.DOCTOR),
  DoctorController.getDoctorProfile
);

router.post(
  "/working-hours",
  auth(UserRole.DOCTOR),
  DoctorController.addWorkingHours
);

router.get(
  "/working-hours",
  auth(UserRole.DOCTOR),
  DoctorController.getWorkingHoursByDay
);

router.get(
  "/appointments",
  auth(),
  DoctorController.getAppointments
);

router.post(
  "/insurance",
  auth(),
  insuranceFileUpload,
  DoctorController.createDoctorInsurance
);

router.get(
  "/insurance",
  auth(),
  DoctorController.getDoctorInsurances
);

router.patch(
  "/insurance/:insuranceId",
  auth(),
  insuranceFileUpload,
  DoctorController.updateDoctorInsurance
);

router.delete(
  "/insurance/:insuranceId",
  auth(),
  DoctorController.deleteDoctorInsurance
);

export const DoctorRoutes = router;
