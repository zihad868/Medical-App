import { UserRole } from "@prisma/client";
import express from "express";
import auth from "../../middlewares/auth";
import { PaymentController } from "./payment.controller";

const router = express.Router();

router.get(
  "/stripe-generate-onboarding-link",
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

export const PaymentRoutes = router;
