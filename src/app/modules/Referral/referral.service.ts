import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import { paginationHelpers } from "../../../utils/paginationHelper";

const createReferral = async (referrerId: string, referredPhone: string) => {
  // Find the referrer
  const referrer = await prisma.user.findUnique({
    where: { id: referrerId },
  });
  if (!referrer)
    throw new ApiError(httpStatus.NOT_FOUND, "Referrer not found");

  // Find the referred user
  const referred = await prisma.user.findUnique({
    where: { phoneNumber: referredPhone },
  });
  if (!referred)
    throw new ApiError(httpStatus.NOT_FOUND, "Referred user not found");

  // Check if referral already exists
  const existingReferral = await prisma.referral.findUnique({
    where: {
      referrerId_referredId: {
        referrerId,
        referredId: referred.id,
      },
    },
  });

  if (existingReferral) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Referral already exists");
  }

  // Create referral
  return await prisma.referral.create({
    data: {
      referrerId,
      referredId: referred.id,
      firstLogin: true, // Mark as first login referral
    },
  });
};

const getMyReferrals = async (userId: string, options: any) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const referrals = await prisma.referral.findMany({
    where: { referrerId: userId },
    include: {
      referred: {
        select: {
          id: true,
          fullName: true,
          phoneNumber: true,
          role: true,
          createdAt: true,
        },
      },
    },
    skip,
    take: limit,
    orderBy: {
      [sortBy]: sortOrder,
    },
  });

  const total = await prisma.referral.count({
    where: { referrerId: userId },
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: referrals,
  };
};

const getReferralCode = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { referralCode: true },
  });

  if (!user?.referralCode) {
    // Generate a new referral code if not exists
    const newCode = `REF${userId.slice(0, 8).toUpperCase()}`;
    await prisma.user.update({
      where: { id: userId },
      data: { referralCode: newCode },
    });
    return { referralCode: newCode };
  }

  return { referralCode: user.referralCode };
};

export const ReferralService = {
  createReferral,
  getMyReferrals,
  getReferralCode,
};
