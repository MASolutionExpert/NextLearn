import { matchPath } from "react-router";

import { routeAccessConfig } from "./app/config/routeAccessConfig";
import { routes } from "./routes";

import type { RouteConfigEntry } from "@react-router/dev/routes";
import type { PermissionRequirement } from "@repo/shared";

export type RouteLeaf = {
  path: string;
  requiresSession: boolean;
  requirement: PermissionRequirement | undefined;
};

const SESSION_LAYOUT_FILE = "modules/Dashboard/UserDashboard.layout.tsx";

const findRouteRequirement = (path: string) =>
  Object.entries(routeAccessConfig).find(([pattern]) =>
    matchPath({ path: pattern, end: true }, `/${path}`),
  )?.[1];

export const getRouteLeaves = (includeDevRoutes = true): RouteLeaf[] => {
  const leaves: RouteLeaf[] = [];
  function visit(entries: RouteConfigEntry[], prefix: string, authenticated: boolean) {
    for (const entry of entries) {
      const path = [prefix, entry.path].filter(Boolean).join("/");
      const requiresSession = authenticated || entry.file === SESSION_LAYOUT_FILE;
      if (entry.children?.length) visit(entry.children, path, requiresSession);
      else leaves.push({ path, requiresSession, requirement: findRouteRequirement(path) });
    }
  }
  visit(routes(includeDevRoutes), "", false);
  if (!leaves.length) throw new Error("The route tree produced no leaf routes");
  return leaves;
};
