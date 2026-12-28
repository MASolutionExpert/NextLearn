import { type Static, Type } from "@sinclair/typebox";

import { UUIDSchema } from "src/common";

import { integrationTenantsSchema } from "./integration.schema";

export const integrationPluginDiscoverySchema = Type.Object({
  tenants: integrationTenantsSchema,
  canConfigurePlugins: Type.Boolean(),
});
export const integrationPluginConfiguredSchema = Type.Object({ tenantId: UUIDSchema });
export const integrationPluginStatusSchema = Type.Object({
  tenantId: UUIDSchema,
  reachable: Type.Boolean(),
  enabled: Type.Boolean(),
});
export type IntegrationPluginDiscovery = Static<typeof integrationPluginDiscoverySchema>;
export type IntegrationPluginConfigured = Static<typeof integrationPluginConfiguredSchema>;
export type IntegrationPluginStatus = Static<typeof integrationPluginStatusSchema>;
