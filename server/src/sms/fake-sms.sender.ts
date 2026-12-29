import { Injectable, Logger } from "@nestjs/common";
import type { SmsSender } from "./sms-sender.js";
import { maskPhone } from "../phone.js";

@Injectable()
export class FakeSmsSender implements SmsSender {
  private readonly logger = new Logger(FakeSmsSender.name);

  async sendOtp(phone: string, code: string): Promise<void> {
    void code;
    this.logger.log(`Fake SMS OTP skipped for ${maskPhone(phone)}`);
  }
}
