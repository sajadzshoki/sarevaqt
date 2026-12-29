import { Injectable, Logger } from "@nestjs/common";
import { apiError } from "../http-error.js";
import type { SmsSender } from "./sms-sender.js";

@Injectable()
export class KavenegarSmsSender implements SmsSender {
  private readonly logger = new Logger(KavenegarSmsSender.name);

  constructor(
    private readonly apiKey: string,
    private readonly template: string,
  ) {}

  async sendOtp(phone: string, code: string): Promise<void> {
    const url = new URL(`https://api.kavenegar.com/v1/${this.apiKey}/verify/lookup.json`);
    url.searchParams.set("receptor", phone);
    url.searchParams.set("token", code);
    url.searchParams.set("template", this.template);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, { method: "GET", signal: controller.signal });
      if (!response.ok) {
        this.logger.error("Kavenegar OTP send failed");
        throw apiError(502, "auth:sms_failed", "SMS send failed");
      }
      const payload = (await response.json()) as { return?: { status?: number } };
      if (payload.return?.status !== 200) {
        this.logger.error("Kavenegar OTP send rejected");
        throw apiError(502, "auth:sms_failed", "SMS send failed");
      }
    } catch (error) {
      if (error && typeof error === "object" && "getStatus" in error) throw error;
      this.logger.error("Kavenegar OTP send failed");
      throw apiError(502, "auth:sms_failed", "SMS send failed");
    } finally {
      clearTimeout(timer);
    }
  }
}
