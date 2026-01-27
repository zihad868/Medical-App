import { Prisma, UserRole, UserStatus } from "@prisma/client";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";
import { IPaginationOptions } from "../../../interfaces/paginations";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";



const AdminStats = async () => {
  const [patientCount, doctorCount, clinicCount] = await Promise.all([
    prisma.user.count({
      where: { role: UserRole.PATIENT },
    }),
    prisma.user.count({
      where: { role: UserRole.DOCTOR },
    }),
    prisma.user.count({
      where: { role: UserRole.CLINIC },
    }),
  ]);

  return {
    patientCount,
    doctorCount,
    clinicCount,
  };
};


const getDoctors = async (filters: any, options: IPaginationOptions) => {
  const { limit, page, skip, sortBy, sortOrder } = paginationHelpers.calculatePagination(options);
  const { searchTerm, speciality, clinicId } = filters;

  const andConditions: Prisma.UserWhereInput[] = [
    { role: UserRole.DOCTOR },
    { status: { not: UserStatus.DELETED } }
  ];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { fullName: { contains: searchTerm, mode: "insensitive" } },
        { email: { contains: searchTerm, mode: "insensitive" } },
        { phoneNumber: { contains: searchTerm, mode: "insensitive" } },
        {
           doctor: {
             speciality: { contains: searchTerm, mode: "insensitive" }
           }
        }
      ]
    });
  }

  if (speciality) {
      andConditions.push({
          doctor: {
              speciality: { contains: speciality, mode: 'insensitive' }
          }
      })
  }

  if (clinicId) {
      andConditions.push({
          doctor: {
              clinicId: clinicId
          }
      })
  }

  const whereConditions: Prisma.UserWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.user.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy: sortBy && sortOrder ? { [sortBy]: sortOrder } : { createdAt: 'desc' },
    select: {
      id: true,
      fullName: true,
      gender: true,
      dateOfBirth: true,
      country: true,
      city: true,
      address: true,
      profileImage: true,
      email: true,
      phoneNumber: true,
      doctor: {
        select: {
          about: true,
          speciality: true,
          experience: true,
          licenseNumber: true,
          consultFee: true,
          clinicId: true,
          joinClinicDate: true,
          clinic: {
            select: {
              clinicName: true
            }
          }
        }
      }
    }
  });

  const total = await prisma.user.count({ where: whereConditions });

  const processedData = result.map(user => ({
    id: user.id,
    fullName: user.fullName,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth,
    country: user.country,
    city: user.city,
    address: user.address,
    profileImage: user.profileImage,
    email: user.email,
    phoneNumber: user.phoneNumber,
    about: user.doctor?.about,
    speciality: user.doctor?.speciality,
    experience: user.doctor?.experience,
    licenseNumber: user.doctor?.licenseNumber,
    consultFee: user.doctor?.consultFee,
    clinicId: user.doctor?.clinicId,
    joinClinicDate: user.doctor?.joinClinicDate,
    clinicName: user.doctor?.clinic?.clinicName
  }));

  return {
    meta: { page, limit, total },
    data: processedData
  };
};

const getPatients = async (filters: any, options: IPaginationOptions) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelpers.calculatePagination(options);
    const { searchTerm } = filters;
  
    const andConditions: Prisma.UserWhereInput[] = [
      { role: UserRole.PATIENT },
      { status: { not: UserStatus.DELETED } }
    ];
  
    if (searchTerm) {
      andConditions.push({
        OR: [
          { fullName: { contains: searchTerm, mode: "insensitive" } },
          { email: { contains: searchTerm, mode: "insensitive" } },
          { phoneNumber: { contains: searchTerm, mode: "insensitive" } }
        ]
      });
    }
  
    const whereConditions: Prisma.UserWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};
  
    const result = await prisma.user.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: sortBy && sortOrder ? { [sortBy]: sortOrder } : { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        gender: true,
        dateOfBirth: true,
        country: true,
        city: true,
        address: true,
        profileImage: true,
        email: true,
        phoneNumber: true,
        status: true,
        createdAt: true
      }
    });
  
    const total = await prisma.user.count({ where: whereConditions });
  
    return {
      meta: { page, limit, total },
      data: result
    };
};

const getClinics = async (filters: any, options: IPaginationOptions) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelpers.calculatePagination(options);
    const { searchTerm, adminVerified } = filters;
  
    const andConditions: Prisma.UserWhereInput[] = [
      { role: UserRole.CLINIC },
      { status: { not: UserStatus.DELETED } }
    ];
  
    console.log("searchTerm",searchTerm);
    if (searchTerm) {
      andConditions.push({
        OR: [
          { fullName: { contains: searchTerm, mode: "insensitive" } },
          { email: { contains: searchTerm, mode: "insensitive" } },
          { phoneNumber: { contains: searchTerm, mode: "insensitive" } },
          { city: { contains: searchTerm, mode: "insensitive" } },
          { country: { contains: searchTerm, mode: "insensitive" } },
          { address: { contains: searchTerm, mode: "insensitive" } },
          { gender: { contains: searchTerm, mode: "insensitive" } },
          {
             clinic: {
             OR: [
              { clinicName: { contains: searchTerm, mode: "insensitive" } },
              { managerName: { contains: searchTerm, mode: "insensitive" } },
              { managerPhone: { contains: searchTerm, mode: "insensitive" } },
              { about: { contains: searchTerm, mode: "insensitive" } },
              { location: { contains: searchTerm, mode: "insensitive" } },
              { contactPhone: { contains: searchTerm, mode: "insensitive" } },
            ]
        }
          }
        ]
      });
    }

    if (adminVerified !== undefined) {
        andConditions.push({
            clinic: {
                adminVerified: adminVerified === 'true'
            }
        })
    }
  
    const whereConditions: Prisma.UserWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};
  
    const result = await prisma.user.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: sortBy && sortOrder ? { [sortBy]: sortOrder } : { createdAt: 'desc' },
      select: {
        id: true,
        country: true,
        city: true,
        address: true,
        email: true,
        phoneNumber: true,
        clinic: {
            select: {
                managerName: true,
                managerPhone: true,
                logo: true,
                clinicName: true,
                about: true,
                contactPhone: true,
                adminVerified: true
            }
        }
      }
    });
  
    const total = await prisma.user.count({ where: whereConditions });

  const processedData = result.map(user => ({
        id: user.id,
        country: user.country,
        city: user.city,
        address: user.address,
        email: user.email,
        phoneNumber: user.phoneNumber,
        managerName: user.clinic?.managerName,
        managerPhone: user.clinic?.managerPhone,
        logo: user.clinic?.logo,
        clinicName: user.clinic?.clinicName,
        about: user.clinic?.about,
        contactPhone: user.clinic?.contactPhone,
        adminVerified: user.clinic?.adminVerified
    }));
  
    return {
      meta: { page, limit, total },
      data: processedData
    };
};

const AdminClinicVerified = async (clinicId: string, adminVerified: boolean) => {

  const clinic = await prisma.user.findUnique({
    where: {
      id: clinicId
    }
  });

  if (!clinic) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Clinic not found');
  }

    const result = await prisma.clinic.update({
        where: {
            userId: clinicId
        },
        data: {
            adminVerified: adminVerified
        }
    });
    return result;
}

const bannedUser = async (userId: string, banned: boolean) => {
    const user = await prisma.user.update({
        where: {
            id: userId
        },
        data: {
            banned: banned
        }
    });
    return user;
}

export const AdminService = {
    getDoctors,
    getPatients,
    getClinics,
    AdminClinicVerified,
    AdminStats,
    bannedUser
};
