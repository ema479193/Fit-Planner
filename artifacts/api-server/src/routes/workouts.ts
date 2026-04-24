import { Router, type IRouter } from "express";
import { eq, desc, asc, sql, inArray, and } from "drizzle-orm";
import {
  db,
  workoutsTable,
  workoutSetsTable,
  exercisesTable,
} from "@workspace/db";
import {
  ListWorkoutsQueryParams,
  CreateWorkoutBody,
  GetWorkoutParams,
  UpdateWorkoutParams,
  UpdateWorkoutBody,
  DeleteWorkoutParams,
  FinishWorkoutParams,
  AddSetParams,
  AddSetBody,
  UpdateSetParams,
  UpdateSetBody,
  DeleteSetParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function durationMinutes(start: Date, end: Date | null): number | null {
  if (!end) return null;
  return Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / 60000),
  );
}

async function workoutSummaries(workoutIds: string[]) {
  if (workoutIds.length === 0) return new Map<string, { totalSets: number; totalVolume: number }>();
  const rows = await db
    .select({
      workoutId: workoutSetsTable.workoutId,
      totalSets: sql<number>`count(*)::int`,
      totalVolume: sql<number>`coalesce(sum(${workoutSetsTable.weight} * ${workoutSetsTable.reps}), 0)::float`,
    })
    .from(workoutSetsTable)
    .where(inArray(workoutSetsTable.workoutId, workoutIds))
    .groupBy(workoutSetsTable.workoutId);

  const map = new Map<string, { totalSets: number; totalVolume: number }>();
  for (const r of rows) {
    map.set(r.workoutId, { totalSets: r.totalSets, totalVolume: r.totalVolume });
  }
  return map;
}

function serializeWorkout(
  w: typeof workoutsTable.$inferSelect,
  summary: { totalSets: number; totalVolume: number } | undefined,
) {
  return {
    id: w.id,
    name: w.name,
    notes: w.notes,
    startedAt: w.startedAt.toISOString(),
    endedAt: w.endedAt ? w.endedAt.toISOString() : null,
    durationMinutes: durationMinutes(w.startedAt, w.endedAt),
    totalSets: summary?.totalSets ?? 0,
    totalVolume: summary?.totalVolume ?? 0,
  };
}

router.get("/workouts", async (req, res): Promise<void> => {
  const params = ListWorkoutsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const limit = params.data.limit ?? 50;

  const workouts = await db
    .select()
    .from(workoutsTable)
    .orderBy(desc(workoutsTable.startedAt))
    .limit(limit);

  const summaries = await workoutSummaries(workouts.map((w) => w.id));
  res.json(workouts.map((w) => serializeWorkout(w, summaries.get(w.id))));
});

router.post("/workouts", async (req, res): Promise<void> => {
  const parsed = CreateWorkoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [workout] = await db
    .insert(workoutsTable)
    .values({
      name: parsed.data.name,
      notes: parsed.data.notes ?? null,
    })
    .returning();

  res.status(201).json(serializeWorkout(workout, undefined));
});

router.get("/workouts/:id", async (req, res): Promise<void> => {
  const params = GetWorkoutParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [workout] = await db
    .select()
    .from(workoutsTable)
    .where(eq(workoutsTable.id, params.data.id));

  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  const sets = await db
    .select({
      id: workoutSetsTable.id,
      workoutId: workoutSetsTable.workoutId,
      exerciseId: workoutSetsTable.exerciseId,
      exerciseName: exercisesTable.name,
      muscleGroup: exercisesTable.muscleGroup,
      setNumber: workoutSetsTable.setNumber,
      reps: workoutSetsTable.reps,
      weight: workoutSetsTable.weight,
      rpe: workoutSetsTable.rpe,
      completedAt: workoutSetsTable.completedAt,
    })
    .from(workoutSetsTable)
    .innerJoin(exercisesTable, eq(workoutSetsTable.exerciseId, exercisesTable.id))
    .where(eq(workoutSetsTable.workoutId, params.data.id))
    .orderBy(asc(workoutSetsTable.completedAt));

  const totalSets = sets.length;
  const totalVolume = sets.reduce((sum, s) => sum + s.weight * s.reps, 0);

  res.json({
    id: workout.id,
    name: workout.name,
    notes: workout.notes,
    startedAt: workout.startedAt.toISOString(),
    endedAt: workout.endedAt ? workout.endedAt.toISOString() : null,
    durationMinutes: durationMinutes(workout.startedAt, workout.endedAt),
    totalSets,
    totalVolume,
    sets: sets.map((s) => ({
      ...s,
      completedAt: s.completedAt.toISOString(),
    })),
  });
});

router.patch("/workouts/:id", async (req, res): Promise<void> => {
  const params = UpdateWorkoutParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateWorkoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const update: Partial<typeof workoutsTable.$inferInsert> = {};
  if (parsed.data.name !== undefined) update.name = parsed.data.name;
  if (parsed.data.notes !== undefined) update.notes = parsed.data.notes;

  const [workout] = await db
    .update(workoutsTable)
    .set(update)
    .where(eq(workoutsTable.id, params.data.id))
    .returning();

  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  const summaries = await workoutSummaries([workout.id]);
  res.json(serializeWorkout(workout, summaries.get(workout.id)));
});

router.delete("/workouts/:id", async (req, res): Promise<void> => {
  const params = DeleteWorkoutParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(workoutsTable)
    .where(eq(workoutsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/workouts/:id/finish", async (req, res): Promise<void> => {
  const params = FinishWorkoutParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [workout] = await db
    .update(workoutsTable)
    .set({ endedAt: new Date() })
    .where(eq(workoutsTable.id, params.data.id))
    .returning();

  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  const summaries = await workoutSummaries([workout.id]);
  res.json(serializeWorkout(workout, summaries.get(workout.id)));
});

router.post("/workouts/:id/sets", async (req, res): Promise<void> => {
  const params = AddSetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = AddSetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [workout] = await db
    .select({ id: workoutsTable.id })
    .from(workoutsTable)
    .where(eq(workoutsTable.id, params.data.id));
  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  const [exercise] = await db
    .select({ id: exercisesTable.id })
    .from(exercisesTable)
    .where(eq(exercisesTable.id, parsed.data.exerciseId));
  if (!exercise) {
    res.status(404).json({ error: "Exercise not found" });
    return;
  }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(workoutSetsTable)
    .where(
      and(
        eq(workoutSetsTable.workoutId, params.data.id),
        eq(workoutSetsTable.exerciseId, parsed.data.exerciseId),
      ),
    );

  const [set] = await db
    .insert(workoutSetsTable)
    .values({
      workoutId: params.data.id,
      exerciseId: parsed.data.exerciseId,
      setNumber: count + 1,
      reps: parsed.data.reps,
      weight: parsed.data.weight,
      rpe: parsed.data.rpe ?? null,
    })
    .returning();

  res.status(201).json({
    ...set,
    completedAt: set.completedAt.toISOString(),
  });
});

router.patch("/sets/:id", async (req, res): Promise<void> => {
  const params = UpdateSetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const update: Partial<typeof workoutSetsTable.$inferInsert> = {};
  if (parsed.data.reps !== undefined) update.reps = parsed.data.reps;
  if (parsed.data.weight !== undefined) update.weight = parsed.data.weight;
  if (parsed.data.rpe !== undefined) update.rpe = parsed.data.rpe;

  const [set] = await db
    .update(workoutSetsTable)
    .set(update)
    .where(eq(workoutSetsTable.id, params.data.id))
    .returning();

  if (!set) {
    res.status(404).json({ error: "Set not found" });
    return;
  }

  res.json({
    ...set,
    completedAt: set.completedAt.toISOString(),
  });
});

router.delete("/sets/:id", async (req, res): Promise<void> => {
  const params = DeleteSetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(workoutSetsTable)
    .where(eq(workoutSetsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Set not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
