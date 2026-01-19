import { UserRole } from "@prisma/client";
import express from "express";
import auth from "../../middlewares/auth";
import { PaymentController } from "./payment.controller";

const router = express.Router();

router.get(
  "/generate-onboarding-link",
  auth(),
  PaymentController.StripeGenerateOnboardingLink
);

router.post(
  "/patient-top-up",
  auth(),
  PaymentController.CreatePatientPayment
);

router.post(
  "/withdraw-payment",
  auth(),
  PaymentController.withdraBalance
);


router.get(
  "/top-up-history",
  auth(),
  PaymentController.getTopUpHistory
);

export const PaymentRoutes = router;
