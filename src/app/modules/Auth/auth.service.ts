import { User } from "@prisma/client";
import httpStatus from "http-status";
import bcrypt from "bcrypt";
import config from "../../../config";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import { jwtHelpers } from "../../../utils/jwtHelpers";

import Twilio from "twilio";
import { generateReferralCode } from "../../../helpars/referralles";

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
const sendOTP = async (phoneNumber: string, OTPSender: string) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
  const hashedOTP = await bcrypt.hash(otp, 10);


  const user = await prisma.user.findUnique({ where: { phoneNumber } });

  if(user?.banned === true){
    throw new ApiError(httpStatus.BAD_REQUEST, "User is banned");
  }

  console.log("otp", otp);

  // Send SMS
  if (OTPSender === "sms") {
    await client.messages.create({
      body: `Your OTP is ${otp}`,
      // from: config.twilio.phoneNumber,
      messagingServiceSid: "MGb5cfa72ee3b602364e1ecffbaff262dd",
      to: phoneNumber,
    });
  }

  // Send WhatsApp
  else if (OTPSender === "whatsapp") {
    await client.messages.create({
      body: `Your OTP is ${otp}`,
      // from: `whatsapp:${config.twilio.phoneNumber}`,
      from: "whatsapp:+14155238886",
      to: `whatsapp:${phoneNumber}`,
    });
  }

  // Upsert user
  await prisma.user.upsert({
    where: { phoneNumber },
    update: { otp: hashedOTP, otpExpiresAt },
    create: {
      phoneNumber,
      otp: hashedOTP,
      otpExpiresAt,
      referralCode: generateReferralCode(),
    },
  });

  return { message: "OTP sent successfully" };
};

// Verify OTP and login
const verifyUserByOTP = async (phoneNumber: string, otp: string) => {
  const user = await prisma.user.findUnique({ where: { phoneNumber } });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");


  if (!user.otp || !user.otpExpiresAt)
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid OTP");

  if (user.otpExpiresAt < new Date())
    throw new ApiError(httpStatus.BAD_REQUEST, "OTP expired");

  const isValidOTP = await bcrypt.compare(otp, user.otp);
  if (!isValidOTP) throw new ApiError(httpStatus.BAD_REQUEST, "Invalid OTP");

  // Clear OTP
  await prisma.user.update({
    where: { phoneNumber },
    data: { otp: null, otpExpiresAt: null },
  });

  const { accessToken, refreshToken } = generateTokens(user);

  // Store tokens
  await prisma.user.update({
    where: { phoneNumber },
    data: { accessToken, refreshToken },
  });

  return { accessToken, refreshToken, profileCompleted: user.profileCompleted, role: user.role };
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
