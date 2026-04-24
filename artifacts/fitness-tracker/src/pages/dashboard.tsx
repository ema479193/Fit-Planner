import { 
  useGetStatsSummary, 
  useGetWeeklyVolume, 
  useGetMuscleGroupBreakdown,
  useGetStreak,
  useGetRecentActivity,
  useGetPersonalRecords 
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Flame, Trophy, TrendingUp, Dumbbell, Calendar, Clock, BarChart3 } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Link } from "wouter";
import { motion } from "framer-motion";

const COLORS = ['#ea580c', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6', '#6366f1'];

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStatsSummary();
  const { data: weeklyVolume, isLoading: volumeLoading } = useGetWeeklyVolume();
  const { data: muscleGroups, isLoading: muscleLoading } = useGetMuscleGroupBreakdown();
  const { data: streak, isLoading: streakLoading } = useGetStreak();
  const { data: recentActivity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: personalRecords, isLoading: recordsLoading } = useGetPersonalRecords();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight text-foreground">Command Center</h1>
        <p className="text-muted-foreground">Your training overview and recent progress.</p>
      </div>

      <motion.div 
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
        variants={container}
        initial="hidden"
        animate="show"
      >
        <motion.div variants={item}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium uppercase tracking-wider">Current Streak</CardTitle>
              <Flame className={`h-4 w-4 ${streak?.currentStreak && streak.currentStreak > 0 ? "text-primary" : "text-muted-foreground"}`} />
            </CardHeader>
            <CardContent>
              {streakLoading ? <Skeleton className="h-8 w-16" /> : (
                <>
                  <div className="text-3xl font-bold">{streak?.currentStreak || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Longest: {streak?.longestStreak || 0} workouts
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium uppercase tracking-wider">Workouts</CardTitle>
              <Dumbbell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-8 w-16" /> : (
                <>
                  <div className="text-3xl font-bold">{stats?.totalWorkouts || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.workoutsThisWeek || 0} this week
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium uppercase tracking-wider">Total Volume</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-8 w-16" /> : (
                <>
                  <div className="text-3xl font-bold">
                    {(stats?.totalVolume || 0).toLocaleString()} <span className="text-sm font-normal text-muted-foreground">kg</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {(stats?.volumeThisWeek || 0).toLocaleString()} kg this week
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium uppercase tracking-wider">Avg Duration</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-8 w-16" /> : (
                <>
                  <div className="text-3xl font-bold">
                    {Math.round(stats?.avgWorkoutDuration || 0)} <span className="text-sm font-normal text-muted-foreground">min</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Per session
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle className="uppercase tracking-wider">Volume History</CardTitle>
            <CardDescription>
              Your total volume lifted over the last 12 weeks.
            </CardDescription>
          </CardHeader>
          <CardContent className="pl-0">
            {volumeLoading ? (
              <div className="flex h-[300px] items-center justify-center">
                <Skeleton className="h-[250px] w-full mx-4" />
              </div>
            ) : weeklyVolume && weeklyVolume.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklyVolume} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="weekStart" 
                      tickFormatter={(val) => format(new Date(val), 'MMM d')}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      tickFormatter={(val) => `${val / 1000}k`}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      dx={-10}
                    />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem' }}
                      labelFormatter={(val) => format(new Date(val), 'MMM d, yyyy')}
                      formatter={(value: number) => [`${value.toLocaleString()} kg`, 'Volume']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="volume" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorVolume)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground flex-col gap-2">
                <BarChart3 className="h-8 w-8 opacity-20" />
                <p>No volume data available.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle className="uppercase tracking-wider">Muscle Distribution</CardTitle>
            <CardDescription>
              Sets completed by muscle group.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {muscleLoading ? (
              <div className="flex h-[300px] items-center justify-center">
                <Skeleton className="h-[250px] w-[250px] rounded-full" />
              </div>
            ) : muscleGroups && muscleGroups.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={muscleGroups}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="sets"
                      nameKey="muscleGroup"
                    >
                      {muscleGroups.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem' }}
                      formatter={(value: number) => [`${value} sets`, 'Volume']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground flex-col gap-2">
                <Activity className="h-8 w-8 opacity-20" />
                <p>No muscle group data available.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="uppercase tracking-wider flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : recentActivity && recentActivity.length > 0 ? (
              <div className="space-y-6">
                {recentActivity.map((activity) => (
                  <div key={activity.workoutId} className="flex items-start gap-4">
                    <div className="bg-primary/10 p-2 rounded-full mt-0.5">
                      <Dumbbell className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <Link href={`/workouts/${activity.workoutId}`} className="font-semibold hover:text-primary transition-colors hover:underline">
                        {activity.workoutName}
                      </Link>
                      <div className="flex items-center text-xs text-muted-foreground gap-3">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDistanceToNow(new Date(activity.startedAt), { addSuffix: true })}
                        </span>
                        <span>•</span>
                        <span>{activity.totalSets} sets</span>
                        <span>•</span>
                        <span>{activity.totalVolume.toLocaleString()} kg</span>
                      </div>
                      {activity.topExercises && activity.topExercises.length > 0 && (
                        <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                          {activity.topExercises.join(", ")}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                <p>No recent workouts.</p>
                <Link href="/workouts" className="text-primary hover:underline mt-2 inline-block text-sm">
                  Log your first workout
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="uppercase tracking-wider flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" />
              Recent Personal Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recordsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : personalRecords && personalRecords.length > 0 ? (
              <div className="space-y-4">
                {personalRecords.slice(0, 5).map((pr, i) => (
                  <div key={`${pr.exerciseId}-${i}`} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="font-semibold">{pr.exerciseName}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(pr.achievedAt), 'MMM d, yyyy')}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">{pr.weight} kg</p>
                      <p className="text-xs text-muted-foreground">for {pr.reps} {pr.reps === 1 ? 'rep' : 'reps'}</p>
                    </div>
                  </div>
                ))}
                {personalRecords.length > 5 && (
                  <div className="pt-2 text-center">
                    <Link href="/records" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                      View all records &rarr;
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                <p>No personal records yet.</p>
                <p className="text-sm mt-1">Keep training to set your baseline.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
