import { Request, Response } from "express";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import { PaymentServices } from "./payment.service";

const CreatePatientPayment = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;
  const result = await PaymentServices.CreatePatientPayment(userId, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment created successfully",
    data: result,
  });
});

const StripeGenerateOnboardingLink = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user.id;
    const result = await PaymentServices.StripeGenerateOnboardingLink(userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Stripe onboarding link generated successfully",
      data: result,
    });
  }
);


const withdrawDoctorBalance = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;
  const { amount } = req.body;
  
  const result = await PaymentServices.withdrawDoctorBalance(userId, amount);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Balance transfer successfully",
    data: result,
  });
});



export const PaymentController = {
  CreatePatientPayment,
  StripeGenerateOnboardingLink,
  withdrawDoctorBalance,
};
