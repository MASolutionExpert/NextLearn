import { hideAi } from "src/common/permissions/ai-access";
import { KavenegarService } from "./services/kavenegar.service";
import {
  SMS_KEY,
  smsInput,
  smsTest,
  smsRecipient,
  smsView,
  smsResult,
  accountResult,
  sendResult,
  type SmsInput,
  type SmsTest,
  type SmsRecipient,
} from "./sms.schema";
import { NotFoundException, Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { PERMISSIONS } from "@repo/shared";
import { Type } from "@sinclair/typebox";
import { Validate } from "nestjs-typebox";

import { baseResponse, BaseResponse, UUIDType } from "src/common";
import { Public } from "src/common/decorators/public.decorator";
import { RequirePermission } from "src/common/decorators/require-permission.decorator";
import { CurrentUser } from "src/common/decorators/user.decorator";
import { PermissionsGuard } from "src/common/guards/permissions.guard";
import { CurrentUserType } from "src/common/types/current-user.type";
import {
  BulkUpsertEnvBody,
  bulkUpsertEnvSchema,
  frontendSSOEnabledResponseSchema,
  frontendStripeConfiguredResponseSchema,
  getEnvResponseSchema,
  stripePublishableKeyResponseSchema,
  isEnvSetupResponseSchema,
  isConfiguredResponseSchema,
  lumaConfiguredResponseSchema,
  loginMethodsResponseSchema,
  loginMethodSetupResponseSchema,
  updateLoginMethodSchema,
  UpdateLoginMethodBody,
} from "src/env/env.schema";
import { EnvService } from "src/env/services/env.service";
import { LoginMethodsService } from "src/env/services/login-methods.service";

import { CONFERENCE_KEY, conferenceInput, conferenceView, type Conference } from "./conference";
import { MailSettingsService } from "./services/mail-settings.service";
import { mailInput, mailView, mailResult, type MailInput } from "./mail.schema";
import {
  sourceView,
  sourceInput,
  sourceResult,
  sourceSettings,
  updateSource,
  type SourceInput,
} from "./learning-sources";
@Controller("env")
@UseGuards(PermissionsGuard)
export class EnvController {
  constructor(
    private readonly envService: EnvService,
    private readonly loginMethodsService: LoginMethodsService,
    private readonly mail: MailSettingsService,
    private readonly kavenegarService: KavenegarService,
  ) {}

  @Public()
  @Get("login-methods")
  @Validate({ response: baseResponse(loginMethodsResponseSchema) })
  async getLoginMethods() {
    return new BaseResponse(await this.loginMethodsService.getLoginMethods());
  }

  @Get("login-methods/setup")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ response: baseResponse(loginMethodSetupResponseSchema) })
  async getLoginMethodSetup() {
    return new BaseResponse(await this.loginMethodsService.getLoginMethodSetup());
  }

  @Post("login-methods")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({
    request: [{ type: "body", schema: updateLoginMethodSchema }],
    response: baseResponse(loginMethodSetupResponseSchema),
  })
  async updateLoginMethod(
    @Body() data: UpdateLoginMethodBody,
    @CurrentUser() currentUser: CurrentUserType,
  ) {
    await this.loginMethodsService.updateLoginMethod(data, currentUser);

    return new BaseResponse(await this.loginMethodsService.getLoginMethodSetup());
  }

  @Post("bulk")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({
    request: [{ type: "body", name: "bulkUpsertEnvBody", schema: bulkUpsertEnvSchema }],
  })
  async bulkUpsertEnv(
    @Body() data: BulkUpsertEnvBody,
    @CurrentUser() currentUser: CurrentUserType,
  ) {
    await this.envService.bulkUpsertEnv(data, currentUser);
    return new BaseResponse({ message: "Upserted secrets successfully" });
  }

  @Public()
  @Get("frontend/sso")
  @Validate({
    response: baseResponse(frontendSSOEnabledResponseSchema),
  })
  async getFrontendSSOEnabled() {
    return new BaseResponse(await this.envService.getSSOEnabled());
  }

  @Public()
  @Get("stripe/publishable-key")
  @Validate({
    response: baseResponse(stripePublishableKeyResponseSchema),
  })
  async getStripePublishableKey() {
    const stripePublishableKey = await this.envService.getStripePublishableKey();

    return new BaseResponse({ publishableKey: stripePublishableKey });
  }

  @Public()
  @Get("frontend/stripe")
  @Validate({
    response: baseResponse(frontendStripeConfiguredResponseSchema),
  })
  async getStripeConfigured() {
    return new BaseResponse(await this.envService.getStripeConfigured());
  }

  @Public()
  @Get("ai")
  @Validate({
    response: baseResponse(isConfiguredResponseSchema),
  })
  async getAIConfigured(@CurrentUser() user?: CurrentUserType) {
    if (hideAi(user)) return new BaseResponse({ enabled: false });
    return new BaseResponse(await this.envService.getAIConfigured());
  }

  @Public()
  @Get("luma")
  @Validate({
    response: baseResponse(lumaConfiguredResponseSchema),
  })
  async getLumaConfigured(@CurrentUser() user?: CurrentUserType) {
    if (hideAi(user))
      return new BaseResponse({
        enabled: false,
        courseGenerationEnabled: false,
        voiceMentorEnabled: false,
        voiceTtsProvider: "cartesia" as const,
      });
    return new BaseResponse(await this.envService.getLumaConfigured());
  }

  @Public()
  @Get("livekit")
  @Validate({
    response: baseResponse(isConfiguredResponseSchema),
  })
  async getLiveKitConfigured() {
    return new BaseResponse(await this.envService.getLiveKitConfigured());
  }

  @Get("config/setup")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({
    response: baseResponse(isEnvSetupResponseSchema),
  })
  async getIsConfigSetup(@CurrentUser("userId") userId: UUIDType) {
    const setup = await this.envService.getEnvSetup(userId);
    return new BaseResponse(setup);
  }

  @Get("conference/settings")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ response: baseResponse(conferenceView) })
  async conferenceSettings() {
    return new BaseResponse(await this.envService.conferenceView());
  }

  @Post("conference/settings")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({
    request: [{ type: "body", schema: conferenceInput }],
    response: baseResponse(mailResult),
  })
  async saveConference(@Body() input: Conference, @CurrentUser() actor: CurrentUserType) {
    return new BaseResponse(await this.envService.setConference(input, actor));
  }

  @Post("conference/test")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({
    request: [{ type: "body", schema: conferenceInput }],
    response: baseResponse(mailResult),
  })
  async testConference(@Body() input: Conference, @CurrentUser() actor: CurrentUserType) {
    return new BaseResponse(await this.envService.setConference(input, actor, true));
  }

  @Get("sms/settings")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ response: baseResponse(smsView) })
  async smsSettings() {
    return new BaseResponse(await this.kavenegarService.view());
  }
  @Post("sms/settings")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ request: [{ type: "body", schema: smsInput }], response: baseResponse(smsResult) })
  async saveSmsSettings(@Body() input: SmsInput, @CurrentUser() actor: CurrentUserType) {
    return new BaseResponse(await this.kavenegarService.save(input, actor));
  }
  @Post("sms/check")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ request: [{ type: "body", schema: smsTest }], response: baseResponse(accountResult) })
  async checkSms(@Body() input: SmsTest) {
    return new BaseResponse(await this.kavenegarService.account(input.key));
  }
  @Post("sms/test")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({
    request: [{ type: "body", schema: smsRecipient }],
    response: baseResponse(sendResult),
  })
  async sendTestSms(@Body() input: SmsRecipient, @CurrentUser() actor: CurrentUserType) {
    return new BaseResponse(await this.kavenegarService.sendTest(input.recipient, actor));
  }
  @Get("mail/settings")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ response: baseResponse(mailView) })
  async mailSettings() {
    return new BaseResponse(await this.mail.view());
  }

  @Post("mail/settings")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ request: [{ type: "body", schema: mailInput }], response: baseResponse(mailResult) })
  async saveMailSettings(@Body() data: MailInput, @CurrentUser() user: CurrentUserType) {
    return new BaseResponse(await this.mail.save(data, user));
  }

  @Post("mail/test")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ request: [{ type: "body", schema: mailInput }], response: baseResponse(mailResult) })
  async testMail(@Body() data: MailInput) {
    return new BaseResponse(await this.mail.test(data));
  }

  @Get("learning-sources")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({ response: baseResponse(sourceView) })
  async learningSources() {
    return new BaseResponse(await sourceSettings(this.envService));
  }

  @Post("learning-sources")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({
    request: [{ type: "body", schema: sourceInput }],
    response: baseResponse(sourceResult),
  })
  async updateLearningSource(@Body() input: SourceInput, @CurrentUser() actor: CurrentUserType) {
    return new BaseResponse(await updateSource(this.envService, input, actor));
  }

  @Get(":envName")
  @RequirePermission(PERMISSIONS.ENV_MANAGE)
  @Validate({
    request: [{ type: "param", name: "envName", schema: Type.String() }],
    response: baseResponse(getEnvResponseSchema),
  })
  async getEnvKey(@Param("envName") envName: string) {
    if (
      envName === "TENANT_MOODLE_SOURCE" ||
      envName === "TENANT_DEFENDER_SOURCE" ||
      envName === SMS_KEY ||
      envName === CONFERENCE_KEY ||
      envName === "TENANT_MAIL_TRANSPORT"
    )
      throw new NotFoundException();
    return new BaseResponse(await this.envService.getEnv(envName));
  }
}
