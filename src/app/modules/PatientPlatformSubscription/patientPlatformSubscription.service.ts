import {
  ClinicPlatformSubscription,
  Country,
  PatientPlatformSubscription,
  UserRole,
} from "@prisma/client";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";

const createOrUpdateSubscription = async (payload: {
  amount: number;
  country: Country;
  card: string;
}) => {
  const existingSubscription =
    await prisma.patientPlatformSubscription.findUnique({
      where: {
        country: payload.country,
      },
    });

  if (existingSubscription) {
    // If country already exists, just update the amount
    const result = await prisma.patientPlatformSubscription.update({
      where: {
        country: payload.country,
      },
      data: {
        amount: payload.amount,
        card: payload.card,
      },
    });
    return result;
  } else {
    // If country doesn't exist, create a new subscription
    const result = await prisma.patientPlatformSubscription.create({
      data: {
        amount: payload.amount,
        countryAmount: payload.amount,
        card: payload.card,
        country: payload.country,
      },
    });
    return result;
  }
};

const getAllSubscriptions = async () => {
  const result = await prisma.patientPlatformSubscription.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
  return result;
};

const getSubscriptionByCountry = async (country: Country) => {
  const result = await prisma.patientPlatformSubscription.findUnique({
    where: {
      country,
    },
  });
  return result;
};

const updateSubscription = async (
  country: Country,
  payload: Partial<PatientPlatformSubscription>,
) => {
  const result = await prisma.patientPlatformSubscription.update({
    where: {
      country,
    },
    data: payload,
  });
  return result;
};

const deleteSubscription = async (country: Country) => {
  const result = await prisma.patientPlatformSubscription.delete({
    where: {
      country,
    },
  });
  return result;
};

export const PatientPlatformSubscriptionService = {
  createOrUpdateSubscription,
  getAllSubscriptions,
  getSubscriptionByCountry,
  updateSubscription,
  deleteSubscription,
};
