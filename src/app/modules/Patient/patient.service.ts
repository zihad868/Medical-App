import { Prisma, UserRole } from "@prisma/client";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";
import { IPaginationOptions } from "../../../interfaces/paginations";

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


interface DoctorFilters {
  search?: string;        // name or speciality
  rating?: number;        // minimum avg rating
  consultFee?: number;    // max fee
  city?: string;
  country?: string;
  speciality?: string;
}

export const getPopularDoctors = async (
  filters: DoctorFilters,
  options: IPaginationOptions
) => {
  const { page, skip, limit } =
    paginationHelpers.calculatePagination(options);

  const { search, rating, consultFee, speciality, city, country } = filters;

  // console.log(search, rating, consultFee, speciality, city, country)

  // 1️⃣ Build Prisma WHERE conditions
  const andConditions: Prisma.UserWhereInput[] = [
    { role: UserRole.DOCTOR },
  ];

  if (city) {
    andConditions.push({ city });
  }

  if (country) {
    andConditions.push({ country });
  }

  if (consultFee) {
    andConditions.push({
      doctor: {
        consultFee: { lte: Number(consultFee) },
      },
    });
  }

  if (speciality) {
    andConditions.push({
      doctor: {
        speciality: {
          contains: speciality,
          mode: "insensitive",
        },
      },
    });
  }

  if (search) {
    andConditions.push({
      OR: [
        {
          fullName: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          doctor: {
            speciality: {
              contains: search,
              mode: "insensitive",
            },
          },
        },
      ],
    });
  }

  const whereConditions: Prisma.UserWhereInput = {
    AND: andConditions,
  };

  // 2️⃣ Fetch doctors
  const doctors = await prisma.user.findMany({
    where: whereConditions,
    include: {
      doctor: true,
      ratingsReceived: {
        select: { rating: true },
      },
    },
  });

  // 3️⃣ Calculate rating & weighted score
  const doctorsWithRating = doctors.map((doc) => {
    const ratings = doc.ratingsReceived.map((r) => r.rating);
    const reviewCount = ratings.length;
    const averageRating = reviewCount
      ? ratings.reduce((a, b) => a + b, 0) / reviewCount
      : 0;

    return {
      id: doc.id,
      name: doc.fullName,
      country: doc.country,
      city: doc.city,
      specialty: doc.doctor?.speciality,
      experience: doc.doctor?.experience,
      fee: doc.doctor?.consultFee,
      profileImage: doc.profileImage,
      rating: Number(averageRating.toFixed(1)),
      reviewCount,
      weightedScore: averageRating * Math.log(1 + reviewCount),
    };
  });

  // 4️⃣ Filter by minimum rating
  const filteredDoctors = rating
    ? doctorsWithRating.filter(
        (d) => d.rating >= Number(rating)
      )
    : doctorsWithRating;

  // 5️⃣ Sort by popularity (weighted score)
  const sortedDoctors = filteredDoctors.sort(
    (a, b) => b.weightedScore - a.weightedScore
  );

  // 6️⃣ Pagination
  const paginatedDoctors = sortedDoctors.slice(
    skip,
    skip + limit
  );

  return {
    meta: {
      page,
      limit,
      total: filteredDoctors.length,
    },
    data: paginatedDoctors,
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
