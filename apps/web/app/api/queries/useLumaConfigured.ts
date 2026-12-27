import { useAiAccess } from "~/hooks/useAiAccess";
import { queryOptions, useQuery } from "@tanstack/react-query";

import { ApiClient } from "~/api/api-client";

export const lumaConfiguredQueryOptions = () =>
  queryOptions({
    queryKey: ["lumaConfigured"],
    queryFn: async () => {
      const response = await ApiClient.api.envControllerGetLumaConfigured();

      return response.data;
    },
    select: (data) => data.data,
  });

export function useLumaConfigured() {
  const canUseAi = useAiAccess();
  const result = useQuery({ ...lumaConfiguredQueryOptions(), enabled: canUseAi });
  return { ...result, data: canUseAi ? result.data : undefined };
}
