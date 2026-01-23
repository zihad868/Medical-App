import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import {
  BalanceTransfer,
  checkPaymentStatus,
  createPaymentIntent,
  createStripeAccount,
  generateAccountLink,
  updateStripeAccountStatus,
} from "../../../helpars/stripe/stripe";
import { ICardPaymentDetails } from "./payment.interface";
import prisma from "../../../shared/prisma";
import { IPaginationOptions } from "../../../interfaces/paginations";
import { paginationHelpers } from "../../../utils/paginationHelper";
import { Prisma } from "@prisma/client";

const CreatePatientPayment = async (
  userId: string,
  payload: ICardPaymentDetails
) => {
  const { paymentMethodId, amount } = payload;

  console.log(paymentMethodId);

  const patient = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!patient) {
    throw new ApiError(httpStatus.NOT_FOUND, "Patient not found");
  }

  const paymentIntent = await createPaymentIntent(amount, paymentMethodId);
  const PaymentStatustus = await checkPaymentStatus(paymentIntent.id);

  if (PaymentStatustus.status === "succeeded") {
    const tx = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id: userId,
        },
        data: {
          wallet: {
            increment: amount,
          },
        },
      });

      // create top up
      await tx.topUp.create({
        data: {
          userId,
          amount,
        },
      });
    });
  }

  return PaymentStatustus;
};

const PatientPlatformSubscription = async (
  userId: string,
  payload: ICardPaymentDetails
) => {
  const { paymentMethodId, amount } = payload;

  console.log(paymentMethodId);

  const patient = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!patient) {
    throw new ApiError(httpStatus.NOT_FOUND, "Patient not found");
  }

  const paymentIntent = await createPaymentIntent(amount, paymentMethodId);
  const PaymentStatustus = await checkPaymentStatus(paymentIntent.id);

  if (PaymentStatustus.status === "succeeded") {
    const tx = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id: userId,
        },
        data: {
          platformSubscriptionActive: true,
        },
      });
    });
  }

  return PaymentStatustus;
};


const ClinicPlatformSubscription = async (
  userId: string,
  payload: ICardPaymentDetails
) => {
  const { paymentMethodId, amount } = payload;

  console.log(paymentMethodId);

  const clinic = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!clinic) {
    throw new ApiError(httpStatus.NOT_FOUND, "Clinic not found");
  }

  const paymentIntent = await createPaymentIntent(amount, paymentMethodId);
  const PaymentStatustus = await checkPaymentStatus(paymentIntent.id);

  if (PaymentStatustus.status === "succeeded") {
    const tx = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id: userId,
        },
        data: {
          platformSubscriptionActive: true,
        },
      });
    });
  }

  return PaymentStatustus;
};

const StripeGenerateOnboardingLink = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      stripeAccountId: true,
      stripeDetailsSubmitted: true,
      stripePayoutsEnabled: true,
      email: true,
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cleaner not found");
  }



  if(!user.email){
    return "Please update your profile set up email"
  }

  let stripeAccountId = user.stripeAccountId;

  if (!stripeAccountId) {
    stripeAccountId = await createStripeAccount(user.email || "");

    await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        stripeAccountId,
      },
    });
  }



  if (stripeAccountId) {
    const account = await updateStripeAccountStatus(stripeAccountId);
    if (account.charges_enabled && account.details_submitted) {
      await prisma.user.update({
        where: {
          id: userId,
        },
        data: {
          stripeDetailsSubmitted: true,
          stripePayoutsEnabled: true,
        },
      });
      return "Profile already completed";
    }
  }

  const generateAccount = await generateAccountLink(stripeAccountId || "");
  return generateAccount;
};

const withdraBalance = async (doctorId: string, amount: number) => {

  const doctor = await prisma.user.findUnique({
    where: {
      id:   doctorId,
    },
  });

  if (!doctor) {
    throw new ApiError(httpStatus.NOT_FOUND, "Doctor not found");
  }

  if (!doctor.stripeDetailsSubmitted && !doctor.stripePayoutsEnabled) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Stripe account not completed");
  }

  if (doctor.wallet < amount) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Insufficient balance");
  }



  const transfer = await BalanceTransfer(
    amount,
    doctor.stripeAccountId || ""
  );

  if (transfer.id) {
    // If Clener need to update wallet
    await prisma.user.update({
      where: {
        id: doctorId,
      },
      data: {
        wallet: {
          decrement: amount,
        },
      },
    });
  
    // Create transfer record
    await prisma.withdraw.create({
      data: {
        userId: doctorId,
        amount: amount,
      },
    });
  }

  return transfer;
};


const getTopUpHistory = async (userId: string, filters: any, options: IPaginationOptions) => {
  const { page, limit, skip, sortBy, sortOrder } = paginationHelpers.calculatePagination(options);
  const { searchTerm, ...filterData } = filters;

  const andConditions: Prisma.TopUpWhereInput[] = [];

  andConditions.push({ userId });

  if (searchTerm) {
    andConditions.push({
      OR: [
        { id: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  if (filterData.startDate) {
    andConditions.push({
        createdAt: {
            gte: new Date(filterData.startDate)
        }
    });
  }

  if (filterData.endDate) {
    andConditions.push({
        createdAt: {
            lte: new Date(filterData.endDate)
        }
    });
  }

  const whereConditions: Prisma.TopUpWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const topUps = await prisma.topUp.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy: {
      [sortBy]: sortOrder,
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
    data: topUps,
  };
};


const getWithdrawHistory = async (userId: string, filters: any, options: IPaginationOptions) => {
  const { page, limit, skip, sortBy, sortOrder } = paginationHelpers.calculatePagination(options);
  const { searchTerm, ...filterData } = filters;

  const andConditions: Prisma.WithdrawWhereInput[] = [];

  andConditions.push({ userId });

  if (searchTerm) {
    andConditions.push({
      OR: [
        { id: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  if (filterData.startDate) {
    andConditions.push({
        createdAt: {
            gte: new Date(filterData.startDate)
        }
    });
  }

  if (filterData.endDate) {
    andConditions.push({
        createdAt: {
            lte: new Date(filterData.endDate)
        }
    });
  }

  const whereConditions: Prisma.WithdrawWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const withdraws = await prisma.withdraw.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy: {
      [sortBy]: sortOrder,
    },
  });

  const total = await prisma.withdraw.count({
    where: whereConditions,
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: withdraws,
  };
};



export const PaymentServices = {
  CreatePatientPayment,
  StripeGenerateOnboardingLink,
  withdraBalance,
  getTopUpHistory,
  getWithdrawHistory,
  PatientPlatformSubscription,
  ClinicPlatformSubscription,
};
