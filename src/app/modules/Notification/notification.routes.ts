import express from "express";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";
import { NotificationController } from "./notification.controller";

const router = express.Router();

router.get(
    "/doctor",
    auth(),
    NotificationController.getDoctorNotification
);

export const NotificationRoutes = router;
