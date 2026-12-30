import { pgView, uuid, boolean, integer, text } from "drizzle-orm/pg-core";
import type { liveTrainingMembers } from "./index";
export const effectiveHosts = pgView("effective_training_hosts", {
  liveTrainingId: uuid("live_training_id").notNull(),
  userId: uuid("user_id").notNull(),
  role: text("role").notNull().$type<typeof liveTrainingMembers.$inferSelect.role>(),
  displayOrder: integer("display_order"),
  inherited: boolean("inherited").notNull(),
  direct: boolean("direct").notNull(),
}).existing();
