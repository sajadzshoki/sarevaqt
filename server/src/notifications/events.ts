import type { Prisma } from "@prisma/client";
import { randomId } from "../crypto-util.js";

export type NotificationTx = Prisma.TransactionClient;

export interface CategoryChangeRequestedPayload {
  businessId: string;
  businessName: string;
  fromCategory: string;
  toCategory: string;
  requestId: string;
}

const DEFINITIONS = {
  "business.category_change_requested": {
    titleKey: "notifications.categoryChangeTitle",
    messageKey: "notifications.categoryChangeMessage",
    recipients: async (tx: NotificationTx) => {
      const admins = await tx.user.findMany({
        where: { role: "admin", active: true },
        select: { id: true },
      });
      return admins.map((admin) => admin.id);
    },
  },
} as const;

export async function publishCategoryChangeRequested(
  tx: NotificationTx,
  payload: CategoryChangeRequestedPayload,
) {
  const definition = DEFINITIONS["business.category_change_requested"];
  const recipientIds = await definition.recipients(tx);
  if (!recipientIds.length) return;
  await tx.notification.createMany({
    data: recipientIds.map((recipientUserId) => ({
      id: randomId("ntf"),
      kind: "business.category_change_requested",
      recipientUserId,
      businessId: payload.businessId,
      businessName: payload.businessName,
      titleKey: definition.titleKey,
      messageKey: definition.messageKey,
      fromCategory: payload.fromCategory,
      toCategory: payload.toCategory,
      requestId: payload.requestId,
      requestStatus: "pending",
      read: false,
    })),
  });
}
