import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import { paginationHelpers } from "../../../utils/paginationHelper";


const ReferralBonus = async (referralCode: string, userId: string
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  
  const referral = await prisma.user.findUnique({
    where: {
      referralCode: referralCode
    }
  })

  if (!referral) throw new ApiError(httpStatus.NOT_FOUND, "Referral code not valid");
  
  // Refer used 
  await prisma.user.update({
    where: {
      id: user.id
    },
    data: {
      totalEarnings: {
        increment: 10
       },
      currentEarnings: {
        increment: 10
      }
    }
  })

  // Referals user
   await prisma.user.update({
    where: {
      id: referral.id
    },
    data: {
      totalReferrals: {
        increment: 1
      },
      totalEarnings: {
        increment: 10
       },
      currentEarnings: {
        increment: 10
      }
    }
  })

}


const claimRefelarsBunus  = async(userId: string, amount: number) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  if (user.currentEarnings < amount) throw new ApiError(httpStatus.BAD_REQUEST, "Insufficient balance");
  
  await prisma.user.update({
    where: {
      id: user.id
    },
    data: {
      wallet: {
        increment: amount
      },
      currentEarnings: {
        decrement: amount
      }
    }
  })
  
}


export const ReferralService = {
  ReferralBonus,
  claimRefelarsBunus
};
