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
    config.jwt.expires_in as string,
  );

  const refreshToken = jwtHelpers.generateToken(
    {
      id: user.id,
      phoneNumber: user.phoneNumber,
      role: user.role,
    },
    config.jwt.refresh_token_secret as string,
    config.jwt.refresh_token_expires_in as string,
  );

  return { accessToken, refreshToken };
};

// Send OTP to phone number
const sendOTP = async (phoneNumber: string, OTPSender: string) => {
  const user = await prisma.user.findUnique({ where: { phoneNumber } });

  if (user?.banned) {
    throw new ApiError(httpStatus.BAD_REQUEST, "User is banned");
  }

  if (!phoneNumber.startsWith("+")) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Phone number must start with + and country code",
    );
  }

  const channel = OTPSender === "whatsapp" ? "whatsapp" : "sms";

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
  const hashedOTP = await bcrypt.hash(otp, 10);

  console.log("otp for testing:", otp);

  // Save OTP to database
  await prisma.user.update({
    where: { phoneNumber },
    data: {
      otp: hashedOTP,
      otpExpiresAt,
    },
  });

  try {
    // Send OTP
    const verification = await client.verify.v2
      .services(`${config.twilio.serviceSid}`)
      .verifications.create({ to: phoneNumber, channel });

    // Track user and referral code
    await prisma.user.upsert({
      where: { phoneNumber },
      update: {},
      create: {
        phoneNumber,
        referralCode: generateReferralCode(),
      },
    });

    return {
      message: "OTP sent successfully",
      status: verification.status, // usually "pending"
    };
  } catch (error: any) {
    console.error("Twilio OTP Error:", error.code, error.message);

    switch (error.code) {
      case 60200:
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          "Invalid phone number format",
        );
      case 60202:
      case 60203:
        throw new ApiError(
          httpStatus.TOO_MANY_REQUESTS,
          "Too many OTP requests. Try later.",
        );
      case 60205:
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          "SMS not supported for this number",
        );
      default:
        throw new ApiError(
          httpStatus.INTERNAL_SERVER_ERROR,
          "Failed to send OTP.",
        );
    }
  }
};

// const sendOTP = async (phoneNumber: string, OTPSender: string) => {
//   const user = await prisma.user.findUnique({ where: { phoneNumber } });

//   if (user?.banned === true) {
//     throw new ApiError(httpStatus.BAD_REQUEST, "User is banned");
//   }

//   try {
//     // Validate phone number format before sending
//     if (!phoneNumber.startsWith("+")) {
//       throw new ApiError(
//         httpStatus.BAD_REQUEST,
//         "Phone number must start with + and country code",
//       );
//     }

//     const channel = OTPSender === "whatsapp" ? "whatsapp" : "sms";

//     console.log("=== OTP Request Details ===");
//     console.log("Phone Number:", phoneNumber);
//     console.log("Channel:", channel);
//     console.log("Service SID:", config.twilio.serviceSid);
//     console.log("Account SID:", config.twilio.accountSid);

//     const verification = await client.verify.v2
//       .services(`${config.twilio.serviceSid}`)
//       .verifications.create({
//         to: phoneNumber,
//         channel: channel,
//       });

//     console.log("✅ OTP Sent Successfully!");
//     console.log("Verification SID:", verification.sid);
//     console.log("Status:", verification.status);

//     if (!user) {
//       await prisma.user.create({
//         data: {
//           phoneNumber,
//           referralCode: generateReferralCode(),
//         },
//       });
//     }

//     return {
//       message: "OTP sent successfully",
//       status: verification.status,
//     };
//   } catch (error: any) {
//     // DON'T throw error yet, log everything first
//     console.error("=== TWILIO ERROR DETAILS ===");
//     console.error("Error Code:", error.code);
//     console.error("Error Status:", error.status);
//     console.error("Error Message:", error.message);
//     console.error("Error Details:", error.detail);
//     console.error("More Info:", error.moreInfo);
//     console.error("Full Error Object:", error);

//     // Now handle the error
//     if (error.code === 60200) {
//       throw new ApiError(
//         httpStatus.BAD_REQUEST,
//         `Twilio Error: ${error.message}`,
//       );
//     }

//     if (error.code === 60203 || error.code === 60202) {
//       throw new ApiError(
//         httpStatus.TOO_MANY_REQUESTS,
//         "Too many attempts. Please try again later.",
//       );
//     }

//     if (error.code === 60205) {
//       throw new ApiError(
//         httpStatus.BAD_REQUEST,
//         "SMS is not supported for this phone number or region",
//       );
//     }

//     if (error.code === 20404) {
//       throw new ApiError(
//         httpStatus.BAD_REQUEST,
//         "Invalid Twilio Service SID. Please check your configuration.",
//       );
//     }

//     // Generic error with full message
//     throw new ApiError(
//       httpStatus.INTERNAL_SERVER_ERROR,
//       error.message || "Failed to send OTP",
//     );
//   }
// };

// // Verify OTP and login
const verifyUserByOTP = async (
  phoneNumber: string,
  otp: string,
  fcmToken?: string,
) => {
  const user = await prisma.user.findUnique({ where: { phoneNumber } });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  try {
    // const verificationCheck = await client.verify.v2
    //   .services(`${config.twilio.serviceSid}`)
    //   .verificationChecks.create({
    //     to: phoneNumber,
    //     code: otp,
    //   });

    // if (verificationCheck.status !== "approved") {
    //   throw new ApiError(httpStatus.BAD_REQUEST, "Invalid or expired OTP");
    // }

    // Manual OTP verification
    if (!user.otp || !user.otpExpiresAt) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "OTP not found. Please resend.",
      );
    }
    const isOTPValid = await bcrypt.compare(otp, user.otp);

    if (!isOTPValid || user.otpExpiresAt < new Date()) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Invalid or expired OTP");
    }

    await prisma.user.update({
      where: { phoneNumber },
      data: { otp: null, otpExpiresAt: null },
    });

    // Generate JWT tokens for login
    const { accessToken, refreshToken } = generateTokens(user);

    // Update user tokens and optional FCM token
    await prisma.user.update({
      where: { phoneNumber },
      data: { accessToken, refreshToken, fcmToken },
    });

    return {
      message: "OTP verified successfully",
      accessToken,
      refreshToken,
      profileCompleted: user.profileCompleted,
      role: user.role,
    };
  } catch (error: any) {
    console.error("Twilio Verification Error:", error.code, error.message);

    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "OTP verification failed. Please try again.",
    );
  }
};

// Final Twilio Verify implementation
// const sendOTP = async (phoneNumber: string, OTPSender: string) => {
//   const user = await prisma.user.findUnique({ where: { phoneNumber } });

//   if (user?.banned === true) {
//     throw new ApiError(httpStatus.BAD_REQUEST, "User is banned");
//   }

//   try {
//     if (!phoneNumber.startsWith("+")) {
//       throw new ApiError(
//         httpStatus.BAD_REQUEST,
//         "Phone number must start with + and country code",
//       );
//     }

//     const channel = OTPSender === "whatsapp" ? "whatsapp" : "sms";

//     // Twilio Verify generates and sends OTP - you don't need the code
//     const verification = await client.verify.v2
//       .services(`${config.twilio.serviceSid}`)
//       .verifications.create({
//         to: phoneNumber,
//         channel: channel,
//       });

//     // Just track when OTP was sent (for rate limiting)
//     await prisma.user.upsert({
//       where: { phoneNumber },
//       update: {},
//       create: {
//         phoneNumber,
//         referralCode: generateReferralCode(),
//       },
//     });

//     return {
//       message: "OTP sent successfully",
//       status: verification.status,
//     };
//   } catch (error: any) {
//     console.error("Twilio OTP Error:", error.code, error.message);

//     if (error.code === 60200) {
//       throw new ApiError(httpStatus.BAD_REQUEST, "Invalid phone number format");
//     }
//     if (error.code === 60203 || error.code === 60202) {
//       throw new ApiError(
//         httpStatus.TOO_MANY_REQUESTS,
//         "Too many OTP requests. Please try again later.",
//       );
//     }
//     if (error.code === 60205) {
//       throw new ApiError(
//         httpStatus.BAD_REQUEST,
//         "SMS is not supported for this phone number",
//       );
//     }

//     throw new ApiError(
//       httpStatus.INTERNAL_SERVER_ERROR,
//       "Failed to send OTP. Please try again.",
//     );
//   }
// };

// // Verification - Twilio checks the OTP, not your database
// const verifyUserByOTP = async (
//   phoneNumber: string,
//   otp: string,
//   fcmToken?: string,
// ) => {
//   const user = await prisma.user.findUnique({ where: { phoneNumber } });

//   if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

//   try {
//     // Twilio Verify validates the OTP
//     const verificationCheck = await client.verify.v2
//       .services(`${config.twilio.serviceSid}`)
//       .verificationChecks.create({
//         to: phoneNumber,
//         code: otp,
//       });

//     if (verificationCheck.status !== "approved") {
//       throw new ApiError(httpStatus.BAD_REQUEST, "Invalid or expired OTP");
//     }

//     const { accessToken, refreshToken } = generateTokens(user);

//     await prisma.user.update({
//       where: { phoneNumber },
//       data: { accessToken, refreshToken, fcmToken },
//     });

//     return {
//       accessToken,
//       refreshToken,
//       profileCompleted: user.profileCompleted,
//       role: user.role,
//     };
//   } catch (error: any) {
//     console.error("Twilio Verification Error:", error.code, error.message);

//     if (error.code === 20404 || error.code === 60202) {
//       throw new ApiError(httpStatus.BAD_REQUEST, "Invalid or expired OTP");
//     }

//     throw new ApiError(
//       httpStatus.BAD_REQUEST,
//       "OTP verification failed. Please try again.",
//     );
//   }
// };

// Refresh access token using refresh token
const refreshToken = async (refreshToken: string) => {
  const decoded = jwtHelpers.verifyToken(
    refreshToken,
    config.jwt.refresh_token_secret as string,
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
