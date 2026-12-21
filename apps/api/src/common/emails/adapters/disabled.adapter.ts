import { Injectable, ServiceUnavailableException } from "@nestjs/common";

import { EmailAdapter } from "./email.adapter";

@Injectable()
export class DisabledAdapter extends EmailAdapter {
  async sendMail(): Promise<void> {
    throw new ServiceUnavailableException("Email delivery is disabled on this installation");
  }
}
