import { GitBranch, Mail, Send, Workflow, Zap } from "lucide-react";

import type { LiveCreatorItem } from "./liveCreator.types";
import type { TFunction } from "i18next";

export function creatorItemPresentation(item: LiveCreatorItem) {
  switch (item.kind) {
    case "automation":
      return { order: 0, icon: Workflow, caption: "liveCreator.kind.automation" };
    case "step":
      if (item.value.type === "trigger")
        return { order: 1, icon: Zap, caption: "automations.trigger" };
      if (item.value.type === "condition")
        return { order: 2, icon: GitBranch, caption: "automationBuilder.condition.title" };
      return { order: 3, icon: Send, caption: "automationBuilder.simulation.errors.actionLabel" };
    case "emailTemplate":
      return { order: 4, icon: Mail, caption: "liveCreator.kind.emailTemplate" };
  }
}

export function creatorItemLabel(item: LiveCreatorItem, t: TFunction) {
  const value = item.value;
  if (typeof value.name === "string" && value.name) return value.name;
  if (value.name && typeof value.name === "object") {
    const name = Object.values(value.name).find(
      (entry) => typeof entry === "string" && entry.trim(),
    );
    if (typeof name === "string") return name;
  }
  if (item.kind === "step") {
    if (value.type === "condition") return t("automationBuilder.condition.title");
    if (value.type === "send_email") return t("automations.sendEmail");
    const config = value.config as { eventKind?: string } | undefined;
    if (typeof config?.eventKind === "string")
      return t("emailTemplates.events." + config.eventKind, { defaultValue: config.eventKind });
  }
  return t(`liveCreator.kind.${item.kind}`);
}
