import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "@prisma/client";
import { DoctorController } from "./doctor.controller";
import { doctorValidation } from "./doctor.validation";

const router = express.Router();

import { s3Uploader } from "../../../helpars/s3Bucket/fileUploadToS3";

const fileUpload = s3Uploader.single("profilePicture");

router.patch(
  "/profile-update",
  auth(),
  fileUpload,
  // validateRequest(doctorValidation.updateDoctorProfileValidationSchema),
  DoctorController.updateDoctorProfile
);

router.get(
  "/profile",
  auth(),
  DoctorController.getDoctorProfile
);

router.post(
  "/working-hours",
  auth(),
  DoctorController.addWorkingHours
);


router.get(
  "/working-hours",
  auth(),
  DoctorController.getWorkingHoursByDay
);



router.get(
  "/appointments",
  auth(),
  DoctorController.getAppointments
);

export const DoctorRoutes = router;
