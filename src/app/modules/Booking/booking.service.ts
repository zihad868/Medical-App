import { BookingStatus } from "@prisma/client";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";

const createBooking = async (patientId: string, payload: any) => {
  const { clinicId, doctorId, date, time } = payload;

  // Check if doctor works on that day
  const workingHours = await prisma.workingHours.findFirst({
    where: {
      doctorId,
      day: new Date(date).toLocaleDateString("en-US", { weekday: "long" }),
      slots: { has: time },
    },
  });
  if (!workingHours) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Doctor not available at this time"
    );
  }

  // Check capacity
  const existingBookings = await prisma.bookingAppointment.count({
    where: {
      doctorId,
      // date: new Date(date),
      // time,
      status: { in: [BookingStatus.PENDING, BookingStatus.INPROGRESS] },
    },
  });
  if (existingBookings >= workingHours.capacity) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Slot is full");
  }

  // Get serial number
  const lastBooking = await prisma.bookingAppointment.findFirst({
    // where: { doctorId, date: new Date(date), time },
    orderBy: { serialNumber: "desc" },
  });
  const serialNumber = lastBooking ? lastBooking.serialNumber + 1 : 1;

  // return await prisma.bookingAppointment.create({
  //   data: {
  //     clinicId,
  //     doctorId,
  //     patientId,
  //     // date: new Date(date),
  //     // time,
  //     serialNumber,
  //     status: BookingStatus.PENDING,
  //   },
  // });
};

const getBookings = async (userId: string, role: string, options: any) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  let where: any = {};
  if (role === "PATIENT") {
    where.patientId = userId;
  } else if (role === "DOCTOR") {
    where.doctorId = userId;
  } else if (role === "CLINIC") {
    where.clinicId = userId;
  }

  const bookings = await prisma.bookingAppointment.findMany({
    where,
    include: {
      patient: true,
      doctor: true,
      clinic: true,
    },
    skip,
    take: limit,
    orderBy: {
      [sortBy]: sortOrder,
    },
  });

  const total = await prisma.bookingAppointment.count({ where });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: bookings,
  };
};

export const BookingService = {
  createBooking,
  getBookings,
};
