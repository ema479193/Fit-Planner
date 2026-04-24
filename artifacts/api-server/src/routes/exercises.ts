import { Router, type IRouter } from "express";
import { and, eq, ilike, asc } from "drizzle-orm";
import { db, exercisesTable } from "@workspace/db";
import {
  ListExercisesQueryParams,
  CreateExerciseBody,
  GetExerciseParams,
  DeleteExerciseParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/exercises", async (req, res): Promise<void> => {
  const params = ListExercisesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = [];
  if (params.data.muscleGroup) {
    conditions.push(eq(exercisesTable.muscleGroup, params.data.muscleGroup));
  }
  if (params.data.search) {
    conditions.push(ilike(exercisesTable.name, `%${params.data.search}%`));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(exercisesTable)
    .where(where)
    .orderBy(asc(exercisesTable.name));

  res.json(rows);
});

router.post("/exercises", async (req, res): Promise<void> => {
  const parsed = CreateExerciseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [exercise] = await db
    .insert(exercisesTable)
    .values({
      name: parsed.data.name,
      muscleGroup: parsed.data.muscleGroup,
      equipment: parsed.data.equipment,
      instructions: parsed.data.instructions ?? null,
      isCustom: true,
    })
    .returning();

  res.status(201).json(exercise);
});

router.get("/exercises/:id", async (req, res): Promise<void> => {
  const params = GetExerciseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [exercise] = await db
    .select()
    .from(exercisesTable)
    .where(eq(exercisesTable.id, params.data.id));

  if (!exercise) {
    res.status(404).json({ error: "Exercise not found" });
    return;
  }

  res.json(exercise);
});

router.delete("/exercises/:id", async (req, res): Promise<void> => {
  const params = DeleteExerciseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(exercisesTable)
    .where(eq(exercisesTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Exercise not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
