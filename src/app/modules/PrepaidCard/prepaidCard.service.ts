import { Prisma } from "@prisma/client";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import { IPaginationOptions } from "../../../interfaces/paginations";
import prisma from "../../../shared/prisma";
import { paginationHelpers } from "../../../utils/paginationHelper";
import { generateUniqueCardNumber } from "../../../helpars/NumberGeneration/card.number";

export const createPrepaidCard = async (payload: { amount: number }) => {
  // Generate a unique prepaid card number
  const cardNumber = await generateUniqueCardNumber();

  // No need to check 'exists' here — generator already ensures uniqueness

  const result = await prisma.prepaidCard.create({
    data: {
      cardNumber,
      amount: payload.amount,
      used: false,
    },
  });

  return result;
};

const getAllPrepaidCards = async (
  filters: { searchTerm?: string; isActive?: string | boolean },
  options: IPaginationOptions
) => {
  const { limit, page, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);
  const { searchTerm, isActive } = filters;

  const andConditions: Prisma.PrepaidCardWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      cardNumber: {
        contains: searchTerm,
        mode: "insensitive",
      },
    });
  }

  if (isActive !== undefined) {
    const isActiveBool = String(isActive) === "true";
    andConditions.push({
      used: isActiveBool,
    });
  }

  const whereConditions: Prisma.PrepaidCardWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.prepaidCard.findMany({
    where: whereConditions,
    skip,
    take: limit,
    select: {
      id: true,
      cardNumber: true,
      amount: true,
      createdAt: true,
      updatedAt: true,
      used: true,
      topUps: {
        select: {
          createdAt: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phoneNumber: true,
              country: true,
              city: true,
              address: true,
              profileImage: true,
            },
          }
        },
      },
    },
    orderBy:
      sortBy && sortOrder
        ? { [sortBy]: sortOrder }
        : {
            createdAt: "desc",
          },
  });

  const total = await prisma.prepaidCard.count({
    where: whereConditions,
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: result,
  };
};

const getPrepaidCardById = async (id: string) => {
  const result = await prisma.prepaidCard.findUnique({
    where: { id },
  });
  return result;
};

const updatePrepaidCard = async (id: string, payload: { isActive?: boolean; amount?: number }) => {
  const result = await prisma.prepaidCard.update({
    where: { id },
    data: payload,
  });
  return result;
};

const deletePrepaidCard = async (id: string) => {
  const result = await prisma.prepaidCard.delete({
    where: { id },
  });
  return result;
};

// User function to redeem/purchase
const purchasePrepaidCard = async (userId: string, payload: { cardNumber: string }) => {
  const card = await prisma.prepaidCard.findUnique({
    where: {
      cardNumber: payload.cardNumber,
    },
  });

  if (!card) {
    throw new ApiError(httpStatus.NOT_FOUND, "Invalid card number");
  }

  if (card.used) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Card is already used");
  }

  // Use a transaction to ensure atomicity
  const result = await prisma.$transaction(async (tx) => {
    // 1. Mark card as inactive (assuming single use)
    await tx.prepaidCard.update({
      where: { id: card.id },
      data: { used: true },
    });

    // 2. Create TopUpPrepaidCard record
    const topUp = await tx.topUp.create({
      data: {
        userId,
        amount: card.amount,
        cardNumber: card.cardNumber,
        type: "RECHARGE",
      },
    });

    // 3. Update User Wallet
    await tx.user.update({
      where: { id: userId },
      data: {
        wallet: { increment: card.amount },
      },
    });

    return topUp;
  });

  return result;
};

const getTopPurchaseList = async (
  filters: { searchTerm?: string },
  options: IPaginationOptions
) => {
  const { limit, page, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);
  const { searchTerm } = filters;

  const andConditions: Prisma.TopUpWhereInput[] = [{type: "RECHARGE"}];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { cardNumber: { contains: searchTerm, mode: "insensitive" } },
             { user: { fullName: { contains: searchTerm, mode: "insensitive" } } },
             { user: { phoneNumber: { contains: searchTerm, mode: "insensitive" } } },
             { user: { email: { contains: searchTerm, mode: "insensitive" } } },
             { user: { country: { contains: searchTerm, mode: "insensitive" } } },
             { user: { city: { contains: searchTerm, mode: "insensitive" } } },
             { user: { address: { contains: searchTerm, mode: "insensitive" } } },
             { user: { profileImage: { contains: searchTerm, mode: "insensitive" } } },
        ],
    });
  }

  const whereConditions: Prisma.TopUpWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.topUp.findMany({
    where: whereConditions,
      select: {
        id: true,
        amount: true,
        cardNumber: true,
        createdAt: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phoneNumber: true,
          country: true,
          city: true,
          address: true,
          profileImage: true,
        },
      },
    },
    skip,
    take: limit,
    orderBy:
      sortBy && sortOrder
        ? { [sortBy]: sortOrder }
        : {
            createdAt: "desc",
          },
  });

  const total = await prisma.topUp.count({
    where: whereConditions,
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: result,
  };
};

export const PrepaidCardService = {
  createPrepaidCard,
  getAllPrepaidCards,
  getPrepaidCardById,
  updatePrepaidCard,
  deletePrepaidCard,
  purchasePrepaidCard,
  getTopPurchaseList,
};
