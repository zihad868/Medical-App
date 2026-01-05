import { Request, Response } from "express";
import httpStatus from "http-status";
import { paginationFields } from "../../../constants/pagination";
import catchAsync from "../../../shared/catchAsync";
import pick from "../../../shared/pick";
import sendResponse from "../../../shared/sendResponse";
import { ClinicService } from "./clinic.service";
import { fileUploadToS3 } from "../../../helpars/s3Bucket/fileUploadToS3";

const updateClinicProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  let logoUrl = "";

  // Upload clinic logo if provided
  if (req.file) {
    const file = req.file;
    const uploadedUrl = await fileUploadToS3(
      "profile",
      "clinic",
      file.originalname,
      file.mimetype,
      file.path
    );
    logoUrl = uploadedUrl;
  }

  // Parse payload
  let payload;
  if (req.body.data) {
    payload = JSON.parse(req.body.data);
  } else {
    payload = req.body;
  }

  const clinicData = { ...payload, ...(logoUrl && { logo: logoUrl }) };

  const result = await ClinicService.updateClinicProfile(userId!, clinicData);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Clinic profile updated successfully",
    data: result,
  });
});

const getClinicProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;

  const result = await ClinicService.getClinicProfile(userId!);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Clinic profile retrieved successfully",
    data: result,
  });
});

const createClinicSpecialist = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const payload = req.body;

    const result = await ClinicService.createClinicSpecialist(userId!, payload);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Clinic specialist created successfully",
      data: result,
    });
  }
);

const getClinicSpecialists = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const options = pick(req.query, paginationFields);

  const result = await ClinicService.getClinicSpecialists(userId!, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Clinic specialists retrieved successfully",
    data: result,
  });
});

const createClinicInsurance = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const payload = req.body;

    const result = await ClinicService.createClinicInsurance(userId!, payload);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Clinic insurance created successfully",
      data: result,
    });
  }
);

const getClinicInsurances = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const options = pick(req.query, paginationFields);

  const result = await ClinicService.getClinicInsurances(userId!, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Clinic insurances retrieved successfully",
    data: result,
  });
});

const createPhotoGallery = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const payload = req.body;

  const result = await ClinicService.createPhotoGallery(userId!, payload);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Photo gallery created successfully",
    data: result,
  });
});

const getPhotoGalleries = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const options = pick(req.query, paginationFields);

  const result = await ClinicService.getPhotoGalleries(userId!, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Photo galleries retrieved successfully",
    data: result,
  });
});

const updateBookingStatus = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { bookingId, status } = req.body;

  const result = await ClinicService.updateBookingStatus(
    userId!,
    bookingId,
    status
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Booking status updated successfully",
    data: result,
  });
});

export const ClinicController = {
  updateClinicProfile,
  getClinicProfile,
  createClinicSpecialist,
  getClinicSpecialists,
  createClinicInsurance,
  getClinicInsurances,
  createPhotoGallery,
  getPhotoGalleries,
  updateBookingStatus,
};
