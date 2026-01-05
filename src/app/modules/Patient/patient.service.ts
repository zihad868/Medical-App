import { UserRole } from "@prisma/client";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";

const getPatientProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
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

      patient: {
        select: {
          latitude: true,
          longitude: true,
          wallet: true,
        },
      },
    },
  });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  return user;
};

const updatePatientProfile = async (userId: string, payload: any) => {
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
      role: UserRole.PATIENT,
      patient: {
        upsert: {
          create: {
            latitude:
              payload.latitude !== undefined
                ? parseFloat(payload.latitude)
                : undefined,
            longitude:
              payload.longitude !== undefined
                ? parseFloat(payload.longitude)
                : undefined,
          },
          update: {
            ...(payload.latitude !== undefined && {
              latitude: parseFloat(payload.latitude),
            }),
            ...(payload.longitude !== undefined && {
              longitude: parseFloat(payload.longitude),
            }),
          },
        },
      },
    },

    // 👇 RETURN ONLY REQUIRED FIELDS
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

    

      patient: {
        select: {
          latitude: true,
          longitude: true,
          wallet: true,
        },
      },
    },
  });

  return updatedUser;
};


const getPopularDoctors = async (options: any, filters: any) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const { rating, consultFee, city, country } = filters;

  const doctors = await prisma.user.findMany({
    where: {
      role: UserRole.DOCTOR,
      ...(city && { city }),
      ...(country && { country }),
      doctor: {
        ...(consultFee && { consultFee: { lte: consultFee } }),
      },
    },
    include: {
      doctor: true,
      ratingsReceived: {
        select: { rating: true },
      },
    },
    skip,
    take: limit,
    orderBy: {
      ratingsReceived: {
        _count: sortOrder === "desc" ? "desc" : "asc",
      },
    },
  });

  // Calculate average rating
  const doctorsWithRating = doctors.map((doctor) => {
    const ratings = doctor.ratingsReceived.map((r) => r.rating);
    const avgRating = ratings.length
      ? ratings.reduce((a, b) => a + b) / ratings.length
      : 0;
    return { ...doctor, averageRating: avgRating };
  });

  // Filter by rating if provided
  const filtered = rating
    ? doctorsWithRating.filter((d) => d.averageRating >= rating)
    : doctorsWithRating;

  const total = filtered.length;

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: filtered.slice(skip, skip + limit),
  };
};

const getNearestClinics = async (
  userLat: number,
  userLng: number,
  options: any
) => {
  const { page, limit, skip } = paginationHelpers.calculatePagination(options);

  const clinics = await prisma.user.findMany({
    where: { role: UserRole.CLINIC },
    include: {
      clinic: {
        include: {
          specialists: true,
          insurances: true,
          galleries: true,
        },
      },
    },
    skip,
    take: limit,
  });

  // Calculate distance and add doctor count
  const clinicsWithDetails = await Promise.all(
    clinics.map(async (clinic) => {
      const distance = calculateDistance(
        userLat,
        userLng,
        clinic.clinic?.latitude || 0,
        clinic.clinic?.longitude || 0
      );
      const doctorCount = await prisma.doctor.count({
        where: { clinicId: clinic.clinic?.id },
      });
      return {
        ...clinic,
        distance,
        doctorCount,
      };
    })
  );

  // Sort by distance
  clinicsWithDetails.sort((a, b) => a.distance - b.distance);

  const total = clinicsWithDetails.length;

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: clinicsWithDetails.slice(skip, skip + limit),
  };
};

// Helper function to calculate distance
const calculateDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
) => {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const PatientService = {
  updatePatientProfile,
  getPatientProfile,
  getPopularDoctors,
  getNearestClinics,
};
