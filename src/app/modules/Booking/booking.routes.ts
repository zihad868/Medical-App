import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "@prisma/client";
import { BookingController } from "./booking.controller";
import { bookingValidation } from "./booking.validation";

const router = express.Router();

router.post(
  "/",
  auth(UserRole.PATIENT),
  validateRequest(bookingValidation.createBookingValidationSchema),
  BookingController.createBooking
);

router.get(
  "/",
  auth(UserRole.PATIENT, UserRole.DOCTOR, UserRole.CLINIC),
  BookingController.getBookings
);

export const BookingRoutes = router;
