import { PERMISSIONS } from "@repo/shared";
import { useCurrentUser } from "~/api/queries/useCurrentUser";
export function useAiAccess() {
  const { data: user } = useCurrentUser();
  return user?.permissions?.includes(PERMISSIONS.AI_USE) === true;
}
