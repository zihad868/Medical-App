import express from "express";
import { UserRole } from "@prisma/client";
import auth from "../../middlewares/auth";
import { PrepaidCardController } from "./prepaidCard.controller";

const router = express.Router();

router.post(
  "/create",
//   auth(UserRole.ADMIN),
  PrepaidCardController.createPrepaidCard
);

router.post(
  "/purchase",
  auth(UserRole.PATIENT, UserRole.DOCTOR, UserRole.CLINIC),
  PrepaidCardController.purchasePrepaidCard
);

router.get(
  "/get-purchase",
  auth(UserRole.ADMIN),
  PrepaidCardController.getPurchasedPrepaidCards
);

router.get(
  "/",
//   auth(UserRole.ADMIN),
  PrepaidCardController.getAllPrepaidCards
);

router.get(
  "/:id",
  auth(UserRole.ADMIN),
  PrepaidCardController.getPrepaidCardById
);

router.patch(
  "/update/:id",
//   auth(UserRole.ADMIN),
  PrepaidCardController.updatePrepaidCard
);

router.delete(
  "/delete/:id",
//   auth(UserRole.ADMIN),
  PrepaidCardController.deletePrepaidCard
);

export const PrepaidCardRoutes = router;
