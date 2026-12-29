import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "@remix-run/react";
import type { ReactNode } from "react";

type Trail = {
  parentEntry?: string;
  owner?: string;
  root: string;
  list?: string;
  course?: string;
  source?: string;
};
const Context = createContext<Trail>({ root: "" });
export function section(path: string) {
  if (/^\/(course\/|admin\/(beta-courses|courses)(\/|$))/.test(path)) return "/courses";
  if (path.startsWith("/live-training/")) return "/meetings";
  if (path.startsWith("/admin/email-templates/")) return "/admin/automations";
  if (path.startsWith("/ai-mentor/practice/")) return "/courses";
  if (path.startsWith("/profile/") || path.startsWith("/helpdesk/")) return "/dashboard";
  return path
    .split("/")
    .slice(0, path.startsWith("/admin/") || path.startsWith("/super-admin/") ? 3 : 2)
    .join("/");
}
export function visit(
  previous: Trail | undefined,
  owner: string,
  path: string,
  search: string,
): Trail {
  const root = section(path);
  const last = previous?.owner === owner ? previous : undefined;
  const here = path + search;
  if (path === root) return { owner, root, list: here };
  const trail: Trail = last?.root === root ? { ...last } : { owner, root };
  if (root === "/courses") {
    if (/^\/course\/[^/]+$/.test(path)) return { ...trail, course: here, source: undefined };
    if (/^\/admin\/beta-courses\/(?!new(?:\/|$))[^/]+/.test(path)) {
      if (last?.root === "/admin/quizzes") trail.source = last.list;
    } else if (!path.includes("/lesson/")) {
      trail.course = undefined;
      trail.source = undefined;
    }
  }
  return trail;
}
export function ReturnProvider({ owner, children }: { owner: string; children: ReactNode }) {
  const { pathname, search, key, hash } = useLocation();
  const action = useNavigationType();
  const stack = useRef<{ key: string; url: string; trail: Trail }[]>([]);
  const entries = stack.current.at(-1)?.trail.owner === owner ? stack.current : [];
  const index = entries.findIndex((e) => e.key === key);
  const previous = index >= 0 ? entries[index].trail : entries.at(-1)?.trail;
  const remaining =
    index >= 0
      ? entries.slice(0, index)
      : action === "POP"
        ? []
        : action === "REPLACE"
          ? entries.slice(0, -1)
          : entries;
  const value = visit(previous, owner, pathname.replace(/\/$/, "") || "/", search);
  value.parentEntry = remaining.at(-1)?.url;
  useLayoutEffect(() => {
    stack.current = [...remaining.slice(-31), { key, url: pathname + search + hash, trail: value }];
  }, [key, pathname, search, hash, remaining, value]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function restore(trail: Trail, href: string) {
  if (href === "/admin/email-templates") return "/admin/automations?tab=email-templates";
  const path = href.split(/[?#]/)[0];
  if (
    path === trail.root &&
    trail.list &&
    (!href.includes("?") || href.startsWith("/courses?view="))
  )
    return trail.list;
  if (trail.course?.split("?")[0] === path) return trail.course;
  return href;
}
export function useReturnTo(href: string) {
  return restore(useContext(Context), href);
}
export function useTrail() {
  return useContext(Context);
}
