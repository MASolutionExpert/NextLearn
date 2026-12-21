import { useQuery } from "@tanstack/react-query";
import { ApiClient } from "~/api/api-client";

export const smsKey = ["admin", "smsSettings"] as const;
export function useSmsSettings() {
  return useQuery({
    queryKey: smsKey,
    queryFn: async () => (await ApiClient.api.envControllerSmsSettings()).data.data,
    staleTime: 30000,
    gcTime: 0,
  });
}
