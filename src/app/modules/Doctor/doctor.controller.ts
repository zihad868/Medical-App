import { Request, Response } from "express";
import httpStatus from "http-status";
import { paginationFields } from "../../../constants/pagination";
import catchAsync from "../../../shared/catchAsync";
import pick from "../../../shared/pick";
import sendResponse from "../../../shared/sendResponse";
import { DoctorService } from "./doctor.service";

const updateDoctorProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const payload = req.body;

  const result = await DoctorService.updateDoctorProfile(userId!, payload);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Doctor profile updated successfully",
    data: result,
  });
});

const getDoctorProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;

  const result = await DoctorService.getDoctorProfile(userId!);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Doctor profile retrieved successfully",
    data: result,
  });
});

const addWorkingHours = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const payload = req.body;

  const result = await DoctorService.addWorkingHours(userId!, payload);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Working hours added successfully",
    data: result,
  });
});

const getAppointments = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const options = pick(req.query, paginationFields);

  const result = await DoctorService.getAppointments(userId!, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Appointments retrieved successfully",
    data: result,
  });
});

export const DoctorController = {
  updateDoctorProfile,
  getDoctorProfile,
  addWorkingHours,
  getAppointments,
};
