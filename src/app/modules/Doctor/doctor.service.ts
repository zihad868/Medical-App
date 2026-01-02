import { UserRole } from "@prisma/client";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";

const getDoctorProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      doctor: {
        include: {
          clinic: true, // Include clinic details if clinicId is set
        },
      },
    },
  });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  return user;
};

const updateDoctorProfile = async (userId: string, payload: any) => {
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(payload.fullName && { fullName: payload.fullName }),
      ...(payload.gender && { gender: payload.gender }),
      ...(payload.dateOfBirth && {
        dateOfBirth: new Date(payload.dateOfBirth),
      }),
      ...(payload.country && { country: payload.country }),
      ...(payload.city && { city: payload.city }),
      ...(payload.address && { address: payload.address }),
      role: UserRole.DOCTOR,
      profileCompleted: true,
    },
  });

  // Upsert Doctor
  await prisma.doctor.upsert({
    where: { userId },
    update: {
      ...(payload.speciality && { speciality: payload.speciality }),
      ...(payload.experience && { experience: payload.experience }),
      ...(payload.licenseNumber && { licenseNumber: payload.licenseNumber }),
      ...(payload.consultFee && { consultFee: payload.consultFee }),
      ...(payload.clinicId && { clinicId: payload.clinicId }),
      ...(payload.wallet !== undefined && { wallet: payload.wallet }),
    },
    create: {
      userId,
      speciality: payload.speciality,
      experience: payload.experience,
      licenseNumber: payload.licenseNumber,
      consultFee: payload.consultFee,
      clinicId: payload.clinicId,
      wallet: payload.wallet || 0,
    },
  });

  return updatedUser;
};

const addWorkingHours = async (userId: string, payload: any) => {
  const { day, slots, capacity } = payload;

  return await prisma.workingHours.create({
    data: {
      doctorId: userId,
      day,
      slots,
      capacity,
    },
  });
};

const getAppointments = async (userId: string, options: any) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const appointments = await prisma.bookingAppointment.findMany({
    where: { doctorId: userId },
    include: {
      patient: true,
      clinic: true,
    },
    skip,
    take: limit,
    orderBy: {
      [sortBy]: sortOrder,
    },
  });

  const total = await prisma.bookingAppointment.count({
    where: { doctorId: userId },
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: appointments,
  };
};

export const DoctorService = {
  updateDoctorProfile,
  getDoctorProfile,
  addWorkingHours,
  getAppointments,
};
