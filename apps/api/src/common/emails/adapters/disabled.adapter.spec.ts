import { ServiceUnavailableException } from "@nestjs/common";

import { DisabledAdapter } from "./disabled.adapter";

it("rejects email delivery when no outbound provider is configured", async () => {
  await expect(new DisabledAdapter().sendMail()).rejects.toBeInstanceOf(ServiceUnavailableException);
});
