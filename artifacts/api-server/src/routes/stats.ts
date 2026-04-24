import { Router, type IRouter } from "express";
import { desc, eq, sql, inArray } from "drizzle-orm";
import {
  db,
  workoutsTable,
  workoutSetsTable,
  exercisesTable,
} from "@workspace/db";

const router: IRouter = Router();

router.get("/stats/summary", async (_req, res): Promise<void> => {
  const [agg] = await db
    .select({
      totalWorkouts: sql<number>`count(*)::int`,
      avgDurationSec: sql<
        number
      >`coalesce(avg(extract(epoch from (${workoutsTable.endedAt} - ${workoutsTable.startedAt}))) filter (where ${workoutsTable.endedAt} is not null), 0)::float`,
      workoutsThisWeek: sql<
        number
      >`count(*) filter (where ${workoutsTable.startedAt} >= date_trunc('week', now()))::int`,
    })
    .from(workoutsTable);

  const [setAgg] = await db
    .select({
      totalSets: sql<number>`count(*)::int`,
      totalVolume: sql<
        number
      >`coalesce(sum(${workoutSetsTable.weight} * ${workoutSetsTable.reps}), 0)::float`,
    })
    .from(workoutSetsTable);

  const [weekAgg] = await db
    .select({
      volumeThisWeek: sql<
        number
      >`coalesce(sum(${workoutSetsTable.weight} * ${workoutSetsTable.reps}) filter (where ${workoutSetsTable.completedAt} >= date_trunc('week', now())), 0)::float`,
    })
    .from(workoutSetsTable);

  res.json({
    totalWorkouts: agg.totalWorkouts,
    workoutsThisWeek: agg.workoutsThisWeek,
    totalVolume: setAgg.totalVolume,
    volumeThisWeek: weekAgg.volumeThisWeek,
    totalSets: setAgg.totalSets,
    avgWorkoutDuration: Math.round(agg.avgDurationSec / 60),
  });
});

router.get("/stats/weekly-volume", async (_req, res): Promise<void> => {
  const rows = await db.execute<{
    week_start: string;
    volume: number;
    workout_count: number;
  }>(sql`
    WITH weeks AS (
      SELECT generate_series(
        date_trunc('week', now()) - interval '11 weeks',
        date_trunc('week', now()),
        interval '1 week'
      )::date AS week_start
    )
    SELECT
      weeks.week_start::text AS week_start,
      COALESCE(SUM(${workoutSetsTable.weight} * ${workoutSetsTable.reps}), 0)::float AS volume,
      COUNT(DISTINCT ${workoutsTable.id})::int AS workout_count
    FROM weeks
    LEFT JOIN ${workoutsTable}
      ON date_trunc('week', ${workoutsTable.startedAt})::date = weeks.week_start
    LEFT JOIN ${workoutSetsTable}
      ON ${workoutSetsTable.workoutId} = ${workoutsTable.id}
    GROUP BY weeks.week_start
    ORDER BY weeks.week_start ASC
  `);

  res.json(
    rows.rows.map((r) => ({
      weekStart: r.week_start,
      volume: Number(r.volume),
      workoutCount: Number(r.workout_count),
    })),
  );
});

router.get("/stats/muscle-group-breakdown", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      muscleGroup: exercisesTable.muscleGroup,
      volume: sql<
        number
      >`coalesce(sum(${workoutSetsTable.weight} * ${workoutSetsTable.reps}), 0)::float`,
      sets: sql<number>`count(*)::int`,
    })
    .from(workoutSetsTable)
    .innerJoin(exercisesTable, eq(workoutSetsTable.exerciseId, exercisesTable.id))
    .where(sql`${workoutSetsTable.completedAt} >= now() - interval '30 days'`)
    .groupBy(exercisesTable.muscleGroup)
    .orderBy(
      desc(
        sql`coalesce(sum(${workoutSetsTable.weight} * ${workoutSetsTable.reps}), 0)`,
      ),
    );

  res.json(rows);
});

router.get("/stats/personal-records", async (_req, res): Promise<void> => {
  const rows = await db.execute<{
    exercise_id: string;
    exercise_name: string;
    muscle_group: string;
    weight: number;
    reps: number;
    achieved_at: string;
  }>(sql`
    SELECT DISTINCT ON (${workoutSetsTable.exerciseId})
      ${workoutSetsTable.exerciseId} AS exercise_id,
      ${exercisesTable.name} AS exercise_name,
      ${exercisesTable.muscleGroup} AS muscle_group,
      ${workoutSetsTable.weight} AS weight,
      ${workoutSetsTable.reps} AS reps,
      ${workoutSetsTable.completedAt} AS achieved_at
    FROM ${workoutSetsTable}
    INNER JOIN ${exercisesTable} ON ${exercisesTable.id} = ${workoutSetsTable.exerciseId}
    ORDER BY ${workoutSetsTable.exerciseId}, ${workoutSetsTable.weight} DESC, ${workoutSetsTable.reps} DESC, ${workoutSetsTable.completedAt} DESC
  `);

  res.json(
    rows.rows.map((r) => ({
      exerciseId: r.exercise_id,
      exerciseName: r.exercise_name,
      muscleGroup: r.muscle_group,
      weight: Number(r.weight),
      reps: Number(r.reps),
      achievedAt: new Date(r.achieved_at).toISOString(),
    })),
  );
});

router.get("/stats/streak", async (_req, res): Promise<void> => {
  const rows = await db.execute<{ day: string }>(sql`
    SELECT DISTINCT date_trunc('day', ${workoutsTable.startedAt})::date::text AS day
    FROM ${workoutsTable}
    ORDER BY day DESC
  `);

  const days = rows.rows.map((r) => r.day);

  if (days.length === 0) {
    res.json({ currentStreak: 0, longestStreak: 0, lastWorkoutDate: null });
    return;
  }

  // Compute current streak (allowing today or yesterday as start)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const dayDate = (s: string) => {
    const d = new Date(s);
    d.setHours(0, 0, 0, 0);
    return d;
  };
  const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();

  let currentStreak = 0;
  let cursor: Date;
  const firstDay = dayDate(days[0]);
  if (sameDay(firstDay, today) || sameDay(firstDay, yesterday)) {
    cursor = firstDay;
    currentStreak = 1;
    for (let i = 1; i < days.length; i++) {
      const expected = new Date(cursor);
      expected.setDate(expected.getDate() - 1);
      const d = dayDate(days[i]);
      if (sameDay(d, expected)) {
        currentStreak++;
        cursor = d;
      } else {
        break;
      }
    }
  }

  // Compute longest streak
  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = dayDate(days[i - 1]);
    const cur = dayDate(days[i]);
    const expected = new Date(prev);
    expected.setDate(expected.getDate() - 1);
    if (sameDay(cur, expected)) {
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }

  res.json({
    currentStreak,
    longestStreak: Math.max(longest, currentStreak),
    lastWorkoutDate: days[0],
  });
});

router.get("/stats/recent-activity", async (_req, res): Promise<void> => {
  const workouts = await db
    .select()
    .from(workoutsTable)
    .orderBy(desc(workoutsTable.startedAt))
    .limit(8);

  if (workouts.length === 0) {
    res.json([]);
    return;
  }

  const ids = workouts.map((w) => w.id);

  const setAgg = await db
    .select({
      workoutId: workoutSetsTable.workoutId,
      totalSets: sql<number>`count(*)::int`,
      totalVolume: sql<
        number
      >`coalesce(sum(${workoutSetsTable.weight} * ${workoutSetsTable.reps}), 0)::float`,
    })
    .from(workoutSetsTable)
    .where(inArray(workoutSetsTable.workoutId, ids))
    .groupBy(workoutSetsTable.workoutId);

  const setMap = new Map<string, { totalSets: number; totalVolume: number }>();
  for (const r of setAgg) {
    setMap.set(r.workoutId, { totalSets: r.totalSets, totalVolume: r.totalVolume });
  }

  const topRows = await db.execute<{
    workout_id: string;
    exercise_name: string;
  }>(sql`
    SELECT workout_id, exercise_name FROM (
      SELECT
        ${workoutSetsTable.workoutId} AS workout_id,
        ${exercisesTable.name} AS exercise_name,
        SUM(${workoutSetsTable.weight} * ${workoutSetsTable.reps}) AS volume,
        ROW_NUMBER() OVER (PARTITION BY ${workoutSetsTable.workoutId} ORDER BY SUM(${workoutSetsTable.weight} * ${workoutSetsTable.reps}) DESC) AS rn
      FROM ${workoutSetsTable}
      INNER JOIN ${exercisesTable} ON ${exercisesTable.id} = ${workoutSetsTable.exerciseId}
      WHERE ${workoutSetsTable.workoutId} IN (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})
      GROUP BY ${workoutSetsTable.workoutId}, ${exercisesTable.name}
    ) ranked WHERE rn <= 3
  `);

  const topMap = new Map<string, string[]>();
  for (const r of topRows.rows) {
    const arr = topMap.get(r.workout_id) ?? [];
    arr.push(r.exercise_name);
    topMap.set(r.workout_id, arr);
  }

  res.json(
    workouts.map((w) => {
      const summary = setMap.get(w.id);
      const duration = w.endedAt
        ? Math.max(0, Math.round((w.endedAt.getTime() - w.startedAt.getTime()) / 60000))
        : null;
      return {
        workoutId: w.id,
        workoutName: w.name,
        startedAt: w.startedAt.toISOString(),
        durationMinutes: duration,
        totalSets: summary?.totalSets ?? 0,
        totalVolume: summary?.totalVolume ?? 0,
        topExercises: topMap.get(w.id) ?? [],
      };
    }),
  );
});

export default router;
