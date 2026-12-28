import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";

import { SessionModule } from "src/auth/session/session.module";
import { CacheModule } from "src/cache/cache.module";
import { getAppConfigLoaders } from "src/common/configuration/app-config-loaders";
import { jwtModuleOptions } from "src/common/configuration/jwt-module-options";
import { EnvModule } from "src/env/env.module";
import { OutboxModule } from "src/outbox/outbox.module";
import { QueueModule } from "src/queue/queue.module";
import { RedisClientsModule } from "src/redis";
import { DbModule } from "src/storage/db/db.module";

import { NativeArchiveModule } from "./native-archive.module";

/**
 * The Nest context of the native-archive queue sandbox: only what fulfilling an archive job needs.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ load: getAppConfigLoaders(), isGlobal: true }),
    JwtModule.registerAsync(jwtModuleOptions),
    DbModule,
    RedisClientsModule,
    SessionModule,
    CacheModule,
    EnvModule,
    QueueModule,
    OutboxModule,
    NativeArchiveModule,
  ],
})
export class NativeArchiveSandboxModule {}
