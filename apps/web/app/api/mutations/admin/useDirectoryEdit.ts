import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient } from "~/api/api-client";

export function useDirectoryEdit() {
  const client = useQueryClient();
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
    onSuccess: () => client.invalidateQueries({ queryKey: ["users", "directory"] }),
  });
}
