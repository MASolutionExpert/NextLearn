import { Injectable } from "@nestjs/common";
import {
  hasAllPermissions,
  PERMISSIONS,
  type PermissionKey,
  type AssistantCreatorDomain,
} from "@repo/shared";

import { EnvService } from "src/env/services/env.service";
import { PermissionsService } from "src/permissions/permissions.service";

export const courseCreatorPermissions = [
  PERMISSIONS.COURSE_AI_GENERATION,
  PERMISSIONS.COURSE_CREATE,
] satisfies PermissionKey[];

@Injectable()
export class AssistantCreatorAccessService {
  constructor(
    private readonly permissions: PermissionsService,
    private readonly env: EnvService,
  ) {}

  async courseAvailable(permissions: PermissionKey[]) {
    return (
      hasAllPermissions(permissions, courseCreatorPermissions) &&
      (await this.env.getLumaConfigured()).courseGenerationEnabled
    );
  }

  /** Called inside the current tenant DB context at proposal time and again before completion. */
  async available(userId: string): Promise<AssistantCreatorDomain[]> {
    const { permissions } = await this.permissions.getUserAccess(userId);
    if (!(await this.env.getLumaConfigured()).courseGenerationEnabled) return [];
    const domains: AssistantCreatorDomain[] = [];
    if (hasAllPermissions(permissions, courseCreatorPermissions)) domains.push("courses");
    if (permissions.includes(PERMISSIONS.AUTOMATION_MANAGE)) domains.push("automations");
    return domains;
  }
}
