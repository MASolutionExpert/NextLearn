import { isAxiosError } from "axios";

export function getLiveTrainingErrorRedirect(error: unknown): "/" | "/meetings" | null {
  if (!isAxiosError(error)) return "/meetings";
  if (error.response?.status === 403) return "/";
  if (error.response?.status === 400 || error.response?.status === 404) return "/meetings";
  return null;
}
