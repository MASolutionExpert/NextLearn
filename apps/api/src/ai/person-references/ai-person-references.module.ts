import { Global, Module } from "@nestjs/common";

import { AiPersonReferencesController } from "./ai-person-references.controller";
import { AiPersonReferencesService } from "./ai-person-references.service";

@Global()
@Module({
  controllers: [AiPersonReferencesController],
  providers: [AiPersonReferencesService],
  exports: [AiPersonReferencesService],
})
export class AiPersonReferencesModule {}
