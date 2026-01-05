import { UserRole } from "@prisma/client";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";

const getDoctorProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      gender: true,
      dateOfBirth: true,
      country: true,
      city: true,
      address: true,
      profileImage: true,
      phoneNumber: true,
      status: true,
      role: true,
      referralCode: true,
      doctor: {
        select: {
          speciality: true,
          experience: true,
          licenseNumber: true,
          consultFee: true,
          clinicId: true,
        },
      },
    },
  });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  return user;
};

const updateDoctorProfile = async (userId: string, payload: any) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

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
      ...(payload.profileImage && { profileImage: payload.profileImage }),
      ...(payload.profileCompleted !== undefined && {
        profileCompleted: payload.profileCompleted,
      }),

      role: UserRole.DOCTOR,

      doctor: {
        upsert: {
          create: {
            speciality: payload.speciality,
            experience:
              payload.experience !== undefined
                ? Number(payload.experience)
                : undefined,
            licenseNumber: payload.licenseNumber,
            consultFee:
              payload.consultFee !== undefined
                ? Number(payload.consultFee)
                : undefined,
            clinicId: payload.clinicId,
          },
          update: {
            ...(payload.speciality && {
              speciality: payload.speciality,
            }),
            ...(payload.experience !== undefined && {
              experience: Number(payload.experience),
            }),
            ...(payload.licenseNumber && {
              licenseNumber: payload.licenseNumber,
            }),
            ...(payload.consultFee !== undefined && {
              consultFee: Number(payload.consultFee),
            }),
            ...(payload.clinicId && {
              clinicId: payload.clinicId,
            }),
          },
        },
      },
    },

    // 👇 RETURN ONLY REQUIRED FIELDS (same pattern as patient)
    select: {
      fullName: true,
      gender: true,
      dateOfBirth: true,
      country: true,
      city: true,
      address: true,
      profileImage: true,

      phoneNumber: true,
      status: true,
      role: true,
      referralCode: true,

      doctor: {
        select: {
          speciality: true,
          experience: true,
          licenseNumber: true,
          consultFee: true,
          clinicId: true,
        },
      },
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
