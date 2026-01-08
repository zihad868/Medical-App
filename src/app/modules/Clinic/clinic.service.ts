import { UserRole } from "@prisma/client";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";

const getClinicProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      country: true,
      city: true,
      address: true,
      phoneNumber: true,
      clinic: {
        select: {
          managerName: true,
          managerPhone: true,
          logo: true,
          clinicName: true,
          about: true,
          contactPhone: true,
          location: true,
          latitude: true,
          longitude: true,
        },
      },
    },
  });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  return user;
};

const updateClinicProfile = async (userId: string, payload: any) => {
  // 1️⃣ Check if user exists
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  // 2️⃣ Update user & upsert clinic
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(payload.fullName && { fullName: payload.fullName }),
      ...(payload.country && { country: payload.country }),
      ...(payload.city && { city: payload.city }),
      ...(payload.address && { address: payload.address }),
      role: UserRole.CLINIC,
      ...(payload.profileCompleted !== undefined && {
        profileCompleted: payload.profileCompleted,
      }),

      clinic: {
        upsert: {
          create: {
            managerName: payload.managerName,
            managerPhone: payload.managerPhone,
            logo: payload.logo,
            clinicName: payload.clinicName,
            about: payload.about,
            contactPhone: payload.contactPhone,
            location: payload.location,
            latitude: payload.latitude,
            longitude: payload.longitude,
          },
          update: {
            ...(payload.managerName && { managerName: payload.managerName }),
            ...(payload.managerPhone && { managerPhone: payload.managerPhone }),
            ...(payload.logo && { logo: payload.logo }),
            ...(payload.clinicName && { clinicName: payload.clinicName }),
            ...(payload.about && { about: payload.about }),
            ...(payload.contactPhone && { contactPhone: payload.contactPhone }),
            ...(payload.location && { location: payload.location }),
            ...(payload.latitude && { latitude: payload.latitude }),
            ...(payload.longitude && { longitude: payload.longitude }),
          },
        },
      },
    },

    // 3️⃣ RETURN ONLY REQUIRED FIELDS
    select: {
      fullName: true,
      country: true,
      city: true,
      address: true,

      phoneNumber: true,
      status: true,
      role: true,
      referralCode: true,

      clinic: {
        select: {
          managerName: true,
          managerPhone: true,
          logo: true,
          clinicName: true,
          about: true,
          contactPhone: true,
          location: true,
          latitude: true,
          longitude: true,
        },
      },
    },
  });

  return updatedUser;
};



const createClinicSpecialist = async (
  userId: string,
  payload: {
    specialistDetails: string;
    image: string;
  }
) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");


  return prisma.clinicSpecialist.create({
    data: {
      clinicId: clinic.id,
      specialistDetails: payload.specialistDetails,
      image: payload.image,
    },
  });
};


const deleteClinicSpecialist = async (userId: string, specialistId: string) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");

  const specialist = await prisma.clinicSpecialist.findUnique({
    where: { id: specialistId },
  });
  if (!specialist) throw new ApiError(httpStatus.NOT_FOUND, "Specialist not found");

  await prisma.clinicSpecialist.delete({
    where: { id: specialistId },
  });
};

const getClinicSpecialists = async (userId: string, options: any) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");

  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const specialists = await prisma.clinicSpecialist.findMany({
    where: { clinicId: clinic.id },
    skip,
    take: limit,
    orderBy: {
      [sortBy]: sortOrder,
    },
  });

  const total = await prisma.clinicSpecialist.count({
    where: { clinicId: clinic.id },
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: specialists,
  };
};

// Similar for ClinicInsurance and PhotoGallery

const createClinicInsurance = async (userId: string, payload: {
  insuranceDetails: string;
  image: string;
}) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");

  return await prisma.clinicInsurance.create({
    data: {
      clinicId: clinic.id,
      insuranceDetails: payload.insuranceDetails,
      image: payload.image,
    },
  });
};

const getClinicInsurances = async (userId: string, options: any) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");

  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const insurances = await prisma.clinicInsurance.findMany({
    where: { clinicId: clinic.id },
    skip,
    take: limit,
    orderBy: {
      [sortBy]: sortOrder,
    },
  });

  const total = await prisma.clinicInsurance.count({
    where: { clinicId: clinic.id },
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: insurances,
  };
};

const deleteClinicInsurance = async (userId: string, insuranceId: string) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");

  const insurance = await prisma.clinicInsurance.findUnique({
    where: { id: insuranceId },
  });
  if (!insurance) throw new ApiError(httpStatus.NOT_FOUND, "Insurance not found");

  await prisma.clinicInsurance.delete({
    where: { id: insuranceId },
  });
};

const createPhotoGallery = async (userId: string, payload: any) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");


  return await prisma.photoGallery.create({
    data: {
      clinicId: clinic.id,
      image: payload.image,
    },
  });
};

const getPhotoGalleries = async (userId: string, options: any) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");

  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const galleries = await prisma.photoGallery.findMany({
    where: { clinicId: clinic.id },
    skip,
    take: limit,
    orderBy: {
      [sortBy]: sortOrder,
    },
  });

  const total = await prisma.photoGallery.count({
    where: { clinicId: clinic.id },
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: galleries,
  };
};

const deletePhotoGallery = async (userId: string, galleryId: string) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");

  const gallery = await prisma.photoGallery.findUnique({
    where: { id: galleryId },
  });
  if (!gallery) throw new ApiError(httpStatus.NOT_FOUND, "Gallery not found");

  await prisma.photoGallery.delete({
    where: { id: galleryId },
  });
};

const updateBookingStatus = async (
  userId: string,
  bookingId: string,
  status: string
) => {
  const booking = await prisma.bookingAppointment.findUnique({
    where: { id: bookingId },
  });
  if (!booking || booking.clinicId !== userId) {
    throw new ApiError(httpStatus.NOT_FOUND, "Booking not found");
  }

  return await prisma.bookingAppointment.update({
    where: { id: bookingId },
    data: { status: status as any },
  });
};


const getBookingHistory = async (userId: string) => {
  const clinic = await prisma.clinic.findUnique({ where: { userId } });
  if (!clinic) throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");

  const bookings = await prisma.bookingAppointment.findMany({
    where: { clinicId: clinic.id },
    include: {
      doctor: {
        select: {
          user: {
            select: {
              fullName: true,
            },
          },
        },
      },
      patient: {
        select: {
          user: {
            select: {
              fullName: true,
            },
          },
        },
      }
    },
  });

  return bookings;
};

export const ClinicService = {
  updateClinicProfile,
  getClinicProfile,
  createClinicSpecialist,
  getClinicSpecialists,
  createClinicInsurance,
  getClinicInsurances,
  createPhotoGallery,
  getPhotoGalleries,
  deletePhotoGallery,
  updateBookingStatus,
  deleteClinicSpecialist,
  deleteClinicInsurance,
};
