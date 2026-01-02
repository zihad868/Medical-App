import { Request, Response } from "express";
import httpStatus from "http-status";
import { paginationFields } from "../../../constants/pagination";
import catchAsync from "../../../shared/catchAsync";
import pick from "../../../shared/pick";
import sendResponse from "../../../shared/sendResponse";
import { PatientService } from "./patient.service";

const updatePatientProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const payload = req.body;

  const result = await PatientService.updatePatientProfile(userId!, payload);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Patient profile updated successfully",
    data: result,
  });
});

const getPatientProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;

  const result = await PatientService.getPatientProfile(userId!);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Patient profile retrieved successfully",
    data: result,
  });
});

const getPopularDoctors = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, paginationFields);
  const filters = pick(req.query, ["rating", "consultFee", "city", "country"]);

  const result = await PatientService.getPopularDoctors(options, filters);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Popular doctors retrieved successfully",
    data: result,
  });
});

const getNearestClinics = catchAsync(async (req: Request, res: Response) => {
  const userLat = parseFloat(req.query.lat as string);
  const userLng = parseFloat(req.query.lng as string);
  const options = pick(req.query, paginationFields);

  const result = await PatientService.getNearestClinics(
    userLat,
    userLng,
    options
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Nearest clinics retrieved successfully",
    data: result,
  });
});

export const PatientController = {
  updatePatientProfile,
  getPatientProfile,
  getPopularDoctors,
  getNearestClinics,
};
