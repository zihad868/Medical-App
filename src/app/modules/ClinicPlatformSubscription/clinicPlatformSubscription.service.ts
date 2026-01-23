import { Country, ClinicPlatformSubscription } from "@prisma/client";
import prisma from "../../../shared/prisma";

const createOrUpdateSubscription = async (payload: {
  amount: number;
  country: Country;
}) => {
  const existingSubscription =
    await prisma.clinicPlatformSubscription.findUnique({
      where: {
        country: payload.country,
      },
    });

  if (existingSubscription) {
    // If country already exists, just update the amount
    const result = await prisma.clinicPlatformSubscription.update({
      where: {
        country: payload.country,
      },
      data: {
        amount: payload.amount,
      },
    });
    return result;
  } else {
    // If country doesn't exist, create a new subscription
    const result = await prisma.clinicPlatformSubscription.create({
      data: payload,
    });
    return result;
  }
};

const getAllSubscriptions = async () => {
  const result = await prisma.clinicPlatformSubscription.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
  return result;
};

const getSubscriptionByCountry = async (country: Country) => {
  const result = await prisma.clinicPlatformSubscription.findUnique({
    where: {
      country,
    },
  });
  return result;
};

const updateSubscription = async (
  country: Country,
  payload: Partial<ClinicPlatformSubscription>,
) => {
  const result = await prisma.clinicPlatformSubscription.update({
    where: {
      country,
    },
    data: payload,
  });
  return result;
};

const deleteSubscription = async (country: Country) => {
  const result = await prisma.clinicPlatformSubscription.delete({
    where: {
      country,
    },
  });
  return result;
};

export const ClinicPlatformSubscriptionService = {
  createOrUpdateSubscription,
  getAllSubscriptions,
  getSubscriptionByCountry,
  updateSubscription,
  deleteSubscription,
};
