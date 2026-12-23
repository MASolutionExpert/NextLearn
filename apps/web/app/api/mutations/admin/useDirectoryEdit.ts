import { queryClient } from "~/api/queryClient";
import { useMutation } from "@tanstack/react-query";
import { ApiClient } from "~/api/api-client";

export function useDirectoryEdit() {
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    }) => ApiClient.api.userControllerEditDirectory(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}
