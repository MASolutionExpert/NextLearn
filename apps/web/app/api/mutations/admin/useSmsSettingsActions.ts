import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient } from "~/api/api-client";
import { smsKey } from "~/api/queries/admin/useSmsSettings";

const api = ApiClient.api;
type Input = Parameters<typeof api.envControllerSaveSmsSettings>[0];
export function useSmsSettingsActions(input: Input, recipient: string) {
  const client = useQueryClient();
  return useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async (action: "save" | "account" | "send") => {
      if (action === "account")
        return { action, ...(await api.envControllerCheckSms({ key: input.key })).data.data };
      if (action === "send")
        return { action, ...(await api.envControllerSendTestSms({ recipient })).data.data };
      await api.envControllerSaveSmsSettings(input);
      return { action };
    },
    onSuccess: async (result) => {
      if (result.action === "save") await client.invalidateQueries({ queryKey: smsKey });
    },
  });
}
