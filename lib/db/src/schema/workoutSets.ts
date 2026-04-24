import {
  pgTable,
  integer,
  doublePrecision,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { workoutsTable } from "./workouts";
import { exercisesTable } from "./exercises";

export const workoutSetsTable = pgTable("workout_sets", {
  id: uuid("id").primaryKey().defaultRandom(),
  workoutId: uuid("workout_id")
    .notNull()
    .references(() => workoutsTable.id, { onDelete: "cascade" }),
  exerciseId: uuid("exercise_id")
    .notNull()
    .references(() => exercisesTable.id, { onDelete: "restrict" }),
  setNumber: integer("set_number").notNull(),
  reps: integer("reps").notNull(),
  weight: doublePrecision("weight").notNull(),
  rpe: doublePrecision("rpe"),
  completedAt: timestamp("completed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type WorkoutSet = typeof workoutSetsTable.$inferSelect;
