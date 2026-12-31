import type { PlatformPolicy } from "@prisma/client";
import type { PrismaService } from "../prisma.service.js";

export const POLICY_ID = "default";

export function toPolicyView(row: PlatformPolicy) {
  return {
    cancellationFreeHours: row.cancellationFreeHours,
    depositRefundPercent: row.depositRefundPercent,
    noShowRefundPercent: row.noShowRefundPercent,
    commissionRateDefault: Number(row.commissionRateDefault),
    depositMinPercent: row.depositMinPercent,
    depositMaxPercent: row.depositMaxPercent,
    depositMinFixed: row.depositMinFixed,
    depositMaxFixed: row.depositMaxFixed,
    businessDocumentRequired: row.businessDocumentRequired,
    paymentHoldMinutes: row.paymentHoldMinutes,
    referralRewardsEnabled: row.referralRewardsEnabled,
    referralDiscountPercent: row.referralDiscountPercent,
    referralRequiredInvites: row.referralRequiredInvites,
    referralMaxCouponsPerUser: row.referralMaxCouponsPerUser,
    referralMaxDiscountAmount: row.referralMaxDiscountAmount,
    referralLimitToCommission: row.referralLimitToCommission,
    foundingEnabled: row.foundingEnabled,
    foundingLimitPerCategory: row.foundingLimitPerCategory,
  };
}

export async function readPolicy(prisma: PrismaService): Promise<PlatformPolicy> {
  const row = await prisma.platformPolicy.findUnique({ where: { id: POLICY_ID } });
  if (!row) throw new Error("platform_policy missing");
  return row;
}
