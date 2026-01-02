import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { ReferralService } from "./referral.service";
import pick from "../../../shared/pick";

const createReferral = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const result = await ReferralService.createReferral(
    userId,
    req.body.referredPhone
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Referral created successfully",
    data: result,
  });
});

const getMyReferrals = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await ReferralService.getMyReferrals(userId, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Referrals retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getReferralCode = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const result = await ReferralService.getReferralCode(userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Referral code retrieved successfully",
    data: result,
  });
});

export const ReferralController = {
  createReferral,
  getMyReferrals,
  getReferralCode,
};
