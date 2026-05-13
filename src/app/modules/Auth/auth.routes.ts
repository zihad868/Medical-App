import { UserRole } from "@prisma/client";
import express from "express";
import { AuthController } from "./auth.controller";
import { authValidation } from "./auth.validation";

const router = express.Router();

router.post("/send-otp", AuthController.sendOTP);

router.post("/verify-otp", AuthController.verifyUserByOTP);

router.get("/refresh-token", AuthController.refreshToken);

export const AuthRoutes = router;
