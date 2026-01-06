import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";

const createRating = async (
  patientId: string,
  doctorId: string,
  rating: number
) => {
  // Check if patient has booking with doctor
  const booking = await prisma.bookingAppointment.findFirst({
    where: {
      patientId,
      doctorId,
      status: "COMPLETE",
    },
  });
  if (!booking) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Cannot rate without completed appointment"
    );
  }

  return await prisma.doctorRating.create({
    data: {
      patientId,
      doctorId,
      rating,
    },
  });
};

const getRatingsForDoctor = async (doctorId: string) => {
  const ratings = await prisma.doctorRating.findMany({
    where: { doctorId },
    include: { patient: true },
  });

  const avgRating = ratings.length
    ? ratings.reduce((a, b) => a + b.rating, 0) / ratings.length
    : 0;

  return {
    averageRating: avgRating,
    ratings,
  };
};

export const RatingService = {
  createRating,
  getRatingsForDoctor,
};
