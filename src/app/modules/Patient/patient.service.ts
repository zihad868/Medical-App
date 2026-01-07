import { Prisma, UserRole } from "@prisma/client";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";
import { IPaginationOptions } from "../../../interfaces/paginations";

interface DoctorFilters {
  search?: string;        // name or speciality
  rating?: number;        // minimum avg rating
  consultFee?: number;    // max fee
  city?: string;
  country?: string;
  speciality?: string;
}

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
      profileCompleted: true,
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


const getPopularDoctors = async (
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
      doctor: {
        include: {
          clinic: true,
        },
      },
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
      clinic: doc.doctor?.clinic?.clinicName,
      rating: Number(averageRating.toFixed(1)),
      reviewCount,
      avgRating: averageRating * Math.log(1 + reviewCount),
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
    (a, b) => b.avgRating - a.avgRating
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


// const getNearestClinics = async (
//   userId: string,
//   filters: DoctorFilters,
//   options: IPaginationOptions
// ) => {
//   const { page, limit, skip } = paginationHelpers.calculatePagination(options);
//   const { search, city, country } = filters;

//   // 1️⃣ Get User Location
//   const user = await prisma.user.findUnique({
//     where: { id: userId },
//     select: {
//       patient: {
//         select: {
//           latitude: true,
//           longitude: true,
//         },
//       },
//     },
//   });

//   const userLat = user?.patient?.latitude || 0;
//   const userLng = user?.patient?.longitude || 0;

//   // 2️⃣ Build Prisma WHERE conditions for Clinics
//   const andConditions: Prisma.UserWhereInput[] = [
//     { role: UserRole.CLINIC },
//   ];

//   if (city) {
//     andConditions.push({ city: { contains: city, mode: "insensitive" } });
//   }

//   if (country) {
//     andConditions.push({ country: { contains: country, mode: "insensitive" } });
//   }

//   if (search) {
//     andConditions.push({
//       OR: [
//         {
//           clinic: {
//             clinicName: {
//               contains: search,
//               mode: "insensitive",
//             },
//           },
//         },
//         {
//           city: {
//             contains: search,
//             mode: "insensitive",
//           },
//         },
//       ],
//     });
//   }

//   const whereConditions: Prisma.UserWhereInput = {
//     AND: andConditions,
//   };

//   // 3️⃣ Fetch all matching clinics (filtering applied DB-side)
//   const clinics = await prisma.user.findMany({
//     where: whereConditions,
//     include: {
//       clinic: {
//         include: {
//           specialists: true,
//           insurances: true,
//           galleries: true,
//         },
//       },
//     },
//   });

//   // 4️⃣ Calculate distance and add doctor count
//   const clinicsWithDetails = await Promise.all(
//     clinics.map(async (clinic) => {
//       const distance = calculateDistance(
//         userLat,
//         userLng,
//         clinic.clinic?.latitude || 0,
//         clinic.clinic?.longitude || 0
//       );
//       const doctorCount = await prisma.doctor.count({
//         where: { clinicId: clinic.clinic?.id },
//       });
//       return {
//         ...clinic,
//         distance,
//         doctorCount,
//       };
//     })
//   );

//   // 5️⃣ Sort by distance
//   clinicsWithDetails.sort((a, b) => a.distance - b.distance);

//   // 6️⃣ Pagination
//   const paginatedClinics = clinicsWithDetails.slice(skip, skip + limit);

//   return {
//     meta: {
//       page,
//       limit,
//       total: clinicsWithDetails.length,
//     },
//     data: paginatedClinics,
//   };
// };

// Helper function to calculate distance

const getNearestClinics = async (
  userId: string,
  filters: DoctorFilters,
  options: IPaginationOptions
) => {
  const { page, limit, skip } =
    paginationHelpers.calculatePagination(options);

  const { search, city, country } = filters;

  // 1️⃣ Get user location
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      patient: {
        select: {
          latitude: true,
          longitude: true,
        },
      },
    },
  });

  const userLat = user?.patient?.latitude ?? 0;
  const userLng = user?.patient?.longitude ?? 0;

  // 2️⃣ Build WHERE conditions
  const andConditions: Prisma.UserWhereInput[] = [
    { role: UserRole.CLINIC },
  ];

  if (city) {
    andConditions.push({
      city: { contains: city, mode: "insensitive" },
    });
  }

  if (country) {
    andConditions.push({
      country: { contains: country, mode: "insensitive" },
    });
  }

  if (search) {
    andConditions.push({
      clinic: {
        clinicName: {
          contains: search,
          mode: "insensitive",
        },
      },
    });
  }

  // 3️⃣ Fetch only required clinic data
  const clinics = await prisma.user.findMany({
    where: { AND: andConditions },
    select: {
      id: true,
      clinic: {
        select: {
          id: true,
          clinicName: true,
          logo: true,
          latitude: true,
          longitude: true,
          specialists: {
            select: { id: true },
          },
        },
      },
    },
  });

  // 4️⃣ Calculate distance & specialist count
  const clinicsWithDistance = clinics
    .filter(c => c.clinic)
    .map(c => {
      const clinic = c.clinic!;
      return {
        clinicUserId: c.id,
        clinicId: clinic.id,
        clinicName: clinic.clinicName,
        logo: clinic.logo,
        specialistCount: clinic.specialists.length,
        distance: calculateDistance(
          userLat,
          userLng,
          clinic.latitude || 0,
          clinic.longitude || 0
        ),
      };
    });

  // 5️⃣ Sort by nearest
  clinicsWithDistance.sort((a, b) => a.distance - b.distance);

  // 6️⃣ Pagination
  const paginatedData = clinicsWithDistance.slice(
    skip,
    skip + limit
  );

  return {
    meta: {
      page,
      limit,
      total: clinicsWithDistance.length,
    },
    data: paginatedData,
  };
};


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

const getClinicDetailsById = async (clinicUserId: string) => {
  const clinicUser = await prisma.user.findUnique({
    where: {
      id: clinicUserId,
      role: UserRole.CLINIC,
    },
    select: {
      id: true,
      phoneNumber: true,
      fullName: true,
      country: true,
      city: true,
      address: true,
      profileImage: true,
      clinic: {
        select: {
          id: true,
          clinicName: true,
          logo: true,
          about: true,
          contactPhone: true,
          location: true,
          latitude: true,
          longitude: true,
          specialists: {
            select: { id: true },
          },
          insurances: true,
          galleries: true,
          createdAt: true,
        },
      },
    },
  });

  if (!clinicUser || !clinicUser.clinic) {
    throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");
  }

  const doctorCount = await prisma.doctor.count({
    where: {
      clinicId: clinicUser.clinic.id,
    },
  });

  return {
    clinicId: clinicUser.clinic.id,
    clinicName: clinicUser.clinic.clinicName,
    logo: clinicUser.clinic.logo,
    phoneNumber: clinicUser.phoneNumber,
    address: clinicUser.address,
    location: clinicUser.clinic.location,
    latitude: clinicUser.clinic.latitude,
    longitude: clinicUser.clinic.longitude,
    specialistCount: clinicUser.clinic.specialists.length,
    doctorCount,
    insurances: clinicUser.clinic.insurances,
    galleries: clinicUser.clinic.galleries,
    createdAt: clinicUser.clinic.createdAt,
  };
};


const getClinicDoctors = async (
  clinicUserId: string,
  filters: DoctorFilters,
  options: IPaginationOptions
) => {
  const { page, skip, limit } = paginationHelpers.calculatePagination(options);
  const { search, rating, consultFee, speciality } = filters;

  // 1️⃣ Get Clinic ID from User ID
  const clinicUser = await prisma.user.findUnique({
    where: { id: clinicUserId, role: UserRole.CLINIC },
    include: { clinic: true },
  });

  if (!clinicUser || !clinicUser.clinic) {
    throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");
  }

  const clinicId = clinicUser.clinic.id;

  // 2️⃣ Build Prisma WHERE conditions
  const andConditions: Prisma.UserWhereInput[] = [
    { role: UserRole.DOCTOR },
    { doctor: { clinicId } },
  ];

  if (consultFee) {
    andConditions.push({ doctor: { consultFee: { lte: Number(consultFee) } } });
  }

  if (speciality) {
    andConditions.push({
      doctor: { speciality: { contains: speciality, mode: "insensitive" } },
    });
  }

  if (search) {
    andConditions.push({
      OR: [
        { fullName: { contains: search, mode: "insensitive" } },
        { doctor: { speciality: { contains: search, mode: "insensitive" } } },
      ],
    });
  }

  const whereConditions: Prisma.UserWhereInput = { AND: andConditions };

  // 3️⃣ Fetch doctors
  const doctors = await prisma.user.findMany({
    where: whereConditions,
    include: {
      doctor: {
        include: {
          clinic: {
            // include: {
            //   galleries: {
            //     select: {
            //       image: true,
            //     },
            //   },
            // },
          },
          // workingDays: {
          //   select: {
          //     day: true,
          //     slots: {
          //       select: {
          //         startTime: true,
          //         endTime: true,
          //         capacity: true,
          //         isActive: true,
          //       }
          //     }
          //   }
          // }
        },
      },
      ratingsReceived: { select: { rating: true } },
    },
  });

  // 4️⃣ Calculate average rating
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
      consultFee: doc.doctor?.consultFee,
      profileImage: doc.profileImage,
      
      clinicName: doc.doctor?.clinic?.clinicName,
      clinicLogo: doc.doctor?.clinic?.logo,
      // clinicPhoto: doc.doctor?.clinic?.galleries,
      rating: Number(averageRating.toFixed(1)), // include in response
      reviewCount,
      // schedule: doc.doctor?.workingDays,
      // about: doc.doctor?.about,
      clinicId: doc.doctor?.clinicId,
      doctorId: doc.doctor?.id,
    };
  });

  // 5️⃣ Filter by minimum rating
  const filteredDoctors = rating
    ? doctorsWithRating.filter((d) => d.rating >= Number(rating))
    : doctorsWithRating;

  // 6️⃣ Sort by average rating high → low
  const sortedDoctors = filteredDoctors.sort((a, b) => b.rating - a.rating);

  // 7️⃣ Pagination
  const paginatedDoctors = sortedDoctors.slice(skip, skip + limit);

  return {
    meta: {
      page,
      limit,
      total: filteredDoctors.length,
    },
    data: paginatedDoctors,
  };
};


const getDoctor = async (doctorId: string) => {
  // 1️⃣ Fetch doctor user
  const doctorUser = await prisma.user.findFirst({
    where: {
      role: UserRole.DOCTOR,
      doctor: {
        id: doctorId,
      },
    },
    include: {
      doctor: {
        include: {
          clinic: {
            include: {
              galleries: {
                select: { image: true },
              },
            },
          },
          workingDays: {
            select: {
              day: true,
              slots: {
                select: {
                  id: true,
                  startTime: true,
                  endTime: true,
                  capacity: true,
                  isActive: true,
                },
              },
            },
          },
        },
      },
      ratingsReceived: {
        select: { rating: true },
      },
    },
  });

  if (!doctorUser || !doctorUser.doctor) {
    throw new ApiError(httpStatus.NOT_FOUND, "Doctor not found");
  }

  // 2️⃣ Calculate rating
  const ratings = doctorUser.ratingsReceived.map((r) => r.rating);
  const reviewCount = ratings.length;
  const averageRating = reviewCount
    ? ratings.reduce((a, b) => a + b, 0) / reviewCount
    : 0;

  // 3️⃣ Shape response
  return {
    id: doctorUser.id,
    name: doctorUser.fullName,
    country: doctorUser.country,
    city: doctorUser.city,
    specialty: doctorUser.doctor.speciality,
    experience: doctorUser.doctor.experience,
    consultFee: doctorUser.doctor.consultFee,
    profileImage: doctorUser.profileImage,

    clinicName: doctorUser.doctor.clinic?.clinicName,
    clinicLogo: doctorUser.doctor.clinic?.logo,
    clinicPhoto: doctorUser.doctor.clinic?.galleries ?? [],

    rating: Number(averageRating.toFixed(1)),
    reviewCount,

    schedule: doctorUser.doctor.workingDays,
    about: doctorUser.doctor.about,

    clinicId: doctorUser.doctor.clinicId,
    doctorId: doctorUser.doctor.id,
  };
};




export const PatientService = {
  updatePatientProfile,
  getPatientProfile,
  getPopularDoctors,
  getNearestClinics,
  getClinicDetailsById,
  getClinicDoctors,
  getDoctor
};
