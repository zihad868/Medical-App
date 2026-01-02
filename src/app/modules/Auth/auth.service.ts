import { User } from "@prisma/client";
import httpStatus from "http-status";
import bcrypt from "bcrypt";
import config from "../../../config";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import { jwtHelpers } from "../../../utils/jwtHelpers";

import Twilio from "twilio";

const client = Twilio(config.twilio.accountSid, config.twilio.authToken);

// Helper to generate access & refresh tokens
const generateTokens = (user: User) => {
  const accessToken = jwtHelpers.generateToken(
    {
      id: user.id,
      phoneNumber: user.phoneNumber,
      role: user.role,
    },
    config.jwt.jwt_secret as string,
    config.jwt.expires_in as string
  );

  const refreshToken = jwtHelpers.generateToken(
    {
      id: user.id,
      phoneNumber: user.phoneNumber,
      role: user.role,
    },
    config.jwt.refresh_token_secret as string,
    config.jwt.refresh_token_expires_in as string
  );

  return { accessToken, refreshToken };
};

// Send OTP to phone number
const sendOTP = async (phoneNumber: string, referralCode?: string) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
  const hashedOTP = await bcrypt.hash(otp, 10);

  // Send SMS
  await client.messages.create({
    body: `Your OTP is ${otp}`,
    from: config.twilio.phoneNumber,
    to: phoneNumber,
  });

  // Optional: send WhatsApp
  // await client.messages.create({
  //   body: `Your OTP is ${otp}`,
  //   from: `whatsapp:${config.twilio.phoneNumber}`,
  //   to: `whatsapp:${phoneNumber}`,
  // });

  // Upsert user
  await prisma.user.upsert({
    where: { phoneNumber },
    update: { otp: hashedOTP, otpExpiresAt },
    create: {
      phoneNumber,
      otp: hashedOTP,
      otpExpiresAt,
      referredByCode: referralCode,
    },
  });

  return { message: "OTP sent successfully" };
};

// Verify OTP and login
const verifyUserByOTP = async (phoneNumber: string, otp: string) => {
  const user = await prisma.user.findUnique({ where: { phoneNumber } });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  if (!user.otp || !user.otpExpiresAt)
    throw new ApiError(httpStatus.BAD_REQUEST, "OTP not sent");

  if (user.otpExpiresAt < new Date())
    throw new ApiError(httpStatus.BAD_REQUEST, "OTP expired");

  const isValidOTP = await bcrypt.compare(otp, user.otp);
  if (!isValidOTP) throw new ApiError(httpStatus.BAD_REQUEST, "Invalid OTP");

  // Clear OTP
  await prisma.user.update({
    where: { phoneNumber },
    data: { otp: null, otpExpiresAt: null },
  });

  // Create referral if user signed with referral code
  if (user.referredByCode) {
    const referrer = await prisma.user.findUnique({
      where: { referralCode: user.referredByCode },
    });
    if (referrer) {
      await prisma.referral.create({
        data: {
          referrerId: referrer.id,
          referredId: user.id,
          firstLogin: true,
        },
      });
    }
  }

  const { accessToken, refreshToken } = generateTokens(user);

  // Store tokens
  await prisma.user.update({
    where: { phoneNumber },
    data: { accessToken, refreshToken },
  });

  return { accessToken, refreshToken };
};

// Refresh access token using refresh token
const refreshToken = async (refreshToken: string) => {
  const decoded = jwtHelpers.verifyToken(
    refreshToken,
    config.jwt.refresh_token_secret as string
  ) as { phoneNumber: string } | null;

  if (!decoded) throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid token");

  const user = await prisma.user.findUnique({
    where: { phoneNumber: decoded.phoneNumber },
  });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  if (user.refreshToken !== refreshToken)
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid token");

  const { accessToken } = generateTokens(user);

  // Update only access token
  await prisma.user.update({
    where: { phoneNumber: user.phoneNumber },
    data: { accessToken },
  });

  return { accessToken };
};

export const AuthServices = {
  sendOTP,
  verifyUserByOTP,
  refreshToken,
};
