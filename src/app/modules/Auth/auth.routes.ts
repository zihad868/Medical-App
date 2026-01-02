import { UserRole } from "@prisma/client";
import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { AuthController } from "./auth.controller";
import { authValidation } from "./auth.validation";

const router = express.Router();

router.post(
  "/send-otp",
  validateRequest(authValidation.sendOTPValidationSchema),
  AuthController.sendOTP
);

router.post(
  "/verify-otp",
  validateRequest(authValidation.verifyOTPValidationSchema),
  AuthController.verifyUserByOTP
);

router.get("/refresh-token", AuthController.refreshToken);

export const AuthRoutes = router;
