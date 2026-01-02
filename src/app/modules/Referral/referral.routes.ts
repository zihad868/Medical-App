import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "@prisma/client";
import { ReferralController } from "./referral.controller";
import { referralValidation } from "./referral.validation";

const router = express.Router();

router.post(
  "/",
  auth(UserRole.PATIENT, UserRole.DOCTOR, UserRole.CLINIC),
  validateRequest(referralValidation.createReferralValidationSchema),
  ReferralController.createReferral
);

router.get(
  "/my-referrals",
  auth(UserRole.PATIENT, UserRole.DOCTOR, UserRole.CLINIC),
  ReferralController.getMyReferrals
);

router.get(
  "/code",
  auth(UserRole.PATIENT, UserRole.DOCTOR, UserRole.CLINIC),
  ReferralController.getReferralCode
);

export const ReferralRoutes = router;
