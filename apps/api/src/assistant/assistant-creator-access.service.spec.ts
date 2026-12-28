import { PERMISSIONS, type PermissionKey } from "@repo/shared";

import { AssistantCreatorAccessService } from "./assistant-creator-access.service";

import type { EnvService } from "src/env/services/env.service";
import type { PermissionsService } from "src/permissions/permissions.service";

describe("AssistantCreatorAccessService", () => {
  function setup(grants: PermissionKey[], courseGenerationEnabled = true) {
    const access = { getUserAccess: jest.fn().mockResolvedValue({ permissions: grants }) };
    return {
      service: new AssistantCreatorAccessService(
        access as unknown as PermissionsService,
        {
          getLumaConfigured: jest.fn().mockResolvedValue({ courseGenerationEnabled }),
        } as unknown as EnvService,
      ),
    };
  }
  it("lists creators only for granted native actions", async () => {
    const { service } = setup([PERMISSIONS.COURSE_CREATE, PERMISSIONS.AUTOMATION_MANAGE]);
    await expect(service.available("manager")).resolves.toEqual(["automations"]);
    const grants = [PERMISSIONS.COURSE_CREATE, PERMISSIONS.COURSE_AI_GENERATION];
    await expect(setup(grants, false).service.available("manager")).resolves.toEqual([]);
    await expect(setup(grants).service.available("manager")).resolves.toEqual(["courses"]);
  });
});
