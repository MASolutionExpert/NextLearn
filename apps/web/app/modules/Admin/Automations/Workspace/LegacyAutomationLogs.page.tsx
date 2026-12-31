import { redirect } from "react-router";

export const clientLoader = () => redirect("/admin/automations?tab=logs");

export default function LegacyAutomationLogsPage() {
  return null;
}
