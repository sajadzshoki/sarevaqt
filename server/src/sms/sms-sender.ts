export interface SmsSender {
  sendOtp(phone: string, code: string): Promise<void>;
}

export const SMS_SENDER = "SMS_SENDER";
