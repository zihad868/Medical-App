import { Request, Response } from "express";
import httpStatus from "http-status";
import { paginationFields } from "../../../constants/pagination";
import catchAsync from "../../../shared/catchAsync";
import pick from "../../../shared/pick";
import sendResponse from "../../../shared/sendResponse";
import { DoctorService } from "./doctor.service";

import { fileUploadToS3 } from "../../../helpars/s3Bucket/fileUploadToS3";
import ApiError from "../../../errors/ApiErrors";

const updateDoctorProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  let profileImage = "";

  if (req.file) {
    const file = req.file;
    const uploadedUrl = await fileUploadToS3(
      "profile",
      "doctor",
      file.originalname,
      file.mimetype,
      file.path
    );
    profileImage = uploadedUrl;
  }

  let payload;
  if (req.body.data) {
     payload = JSON.parse(req.body.data);
  } else {
     payload = req.body;
  }
  
  const doctorData = { ...payload, ...(profileImage && { profileImage }) };

  const result = await DoctorService.updateDoctorProfile(userId!, doctorData);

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
  const userId = req.user.id;
  const payload = req.body;

  const result = await DoctorService.addWorkingHours(userId, payload);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Working hours saved successfully",
    data: result,
  });
});


const getWorkingHoursByDay = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { day } = req.query;
  
  console.log("-->",day);

  if (!day) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Day is required");
  }

  const result = await DoctorService.getWorkingHoursByDay(
    userId!,
    day as string
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `Working hours for ${day} retrieved successfully`,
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
  getWorkingHoursByDay,
  getAppointments,
};
