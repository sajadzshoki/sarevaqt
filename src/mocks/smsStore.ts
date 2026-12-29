import { normalizePhone } from "@/lib/phone";
import { readJson, writeJson } from "./store";

/** Mock SMS outbox (MANUAL-5, D141): recorded sends the real API would dispatch. */
export interface SmsMessage {
  id: string;
  kind: "manual_booking_invite";
  phone: string;
  businessId: string;
  body: string;
  createdAt: string;
}

const KEY = "smsMessages";

/** Minimum gap between two invite SMS deliveries to the same phone, any business. */
export const INVITE_SMS_RATE_LIMIT_MS = 24 * 60 * 60 * 1000;

export function readSmsMessages(): SmsMessage[] {
  const stored = readJson<SmsMessage[] | null>(KEY, null);
  return Array.isArray(stored) ? stored : [];
}

export function appendSmsMessage(message: SmsMessage): SmsMessage[] {
  const messages = [...readSmsMessages(), message];
  writeJson(KEY, messages);
  return messages;
}

/** MANUAL-5: an invite is sent at most once per phone per business. */
export function manualBookingInviteSentTo(businessId: string, phone: string): boolean {
  const normalized = normalizePhone(phone);
  return readSmsMessages().some((message) =>
    message.kind === "manual_booking_invite"
    && message.businessId === businessId
    && normalizePhone(message.phone) === normalized);
}

/** MANUAL-5: ISO instant of the last invite sent to this phone, if any. */
export function lastManualBookingInviteAt(phone: string): string | null {
  const normalized = normalizePhone(phone);
  const sent = readSmsMessages()
    .filter((message) => message.kind === "manual_booking_invite" && normalizePhone(message.phone) === normalized)
    .map((message) => message.createdAt)
    .sort();
  return sent[sent.length - 1] ?? null;
}
