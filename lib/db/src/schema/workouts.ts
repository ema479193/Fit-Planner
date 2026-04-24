import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const workoutsTable = pgTable("workouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  notes: text("notes"),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
});

export type Workout = typeof workoutsTable.$inferSelect;
