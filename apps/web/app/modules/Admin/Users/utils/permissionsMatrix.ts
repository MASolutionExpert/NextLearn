import { PERMISSIONS, type PermissionKey } from "@repo/shared";

const HIDDEN_PERMISSION_MATRIX_ROWS = new Set<PermissionKey>([
  PERMISSIONS.FORUM_READ,
  PERMISSIONS.FORUM_TOPIC_CREATE,
  PERMISSIONS.FORUM_POST_CREATE,
  PERMISSIONS.FORUM_POST_REACT,
  PERMISSIONS.FORUM_POST_DELETE,
  PERMISSIONS.FILE_UPLOAD,
  PERMISSIONS.FILE_DELETE,
  PERMISSIONS.QA_MANAGE_OWN,
]);

export type PermissionMatrixRole = {
  slug: string;
  label: string;
  permissions: PermissionKey[];
};

export type PermissionMatrixRow = {
  permission: PermissionKey;
  grants: Record<string, boolean>;
};

type BuildPermissionMatrixParams = {
  roles: PermissionMatrixRole[];
  permissionsOrder: PermissionKey[];
};

export const buildPermissionMatrix = ({
  roles,
  permissionsOrder,
}: BuildPermissionMatrixParams): PermissionMatrixRow[] => {
  const indexed = roles.map(({ slug, permissions }) => ({
    slug,
    permissions: new Set(permissions),
  }));
  return permissionsOrder
    .filter((permission) => !HIDDEN_PERMISSION_MATRIX_ROWS.has(permission))
    .map((permission) => ({
      permission,
      grants: indexed.reduce<Record<string, boolean>>((acc, role) => {
        acc[role.slug] = role.permissions.has(permission);
        return acc;
      }, {}),
    }));
};

type BuildPermissionsUnionParams = {
  roleSlugs: string[];
  permissionsByRoleSlug: Record<string, PermissionKey[]>;
  permissionsOrder: PermissionKey[];
};

export const buildPermissionsUnionForRoleSlugs = ({
  roleSlugs,
  permissionsByRoleSlug,
  permissionsOrder,
}: BuildPermissionsUnionParams): PermissionKey[] => {
  const grantedPermissions = new Set<PermissionKey>();

  roleSlugs.forEach((roleSlug) => {
    (permissionsByRoleSlug[roleSlug] ?? []).forEach((permission) => {
      grantedPermissions.add(permission);
    });
  });

  return permissionsOrder.filter((permission) => grantedPermissions.has(permission));
};
