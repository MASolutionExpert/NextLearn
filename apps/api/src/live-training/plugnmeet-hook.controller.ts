import type { RawBodyRequest } from "@nestjs/common";
import { Controller, Headers, HttpCode, Post, Req, UnauthorizedException } from "@nestjs/common";
import { Public } from "src/common/decorators/public.decorator";
import { LiveTrainingSessionsService } from "./live-training-sessions/live-training-sessions.service";
import type { Request } from "express";

@Public()
@Controller("live-training/plugnmeet")
export class ConferenceHookController {
  constructor(private readonly service: LiveTrainingSessionsService) {}
  @Post("webhook")
  @HttpCode(200)
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers("authorization") auth?: string,
    @Headers("hash-token") hash?: string,
  ) {
    const token = auth || hash;
    const raw = req.rawBody ?? req.body;
    if (!token || !Buffer.isBuffer(raw)) throw new UnauthorizedException();
    await this.service.externalEvent(raw.toString("utf8"), token);
    return { received: true };
  }
}
