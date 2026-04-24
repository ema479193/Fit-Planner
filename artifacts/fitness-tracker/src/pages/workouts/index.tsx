import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  useListWorkouts, 
  useCreateWorkout,
  getListWorkoutsQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, formatDistanceToNow } from "date-fns";
import { 
  Plus, 
  Calendar, 
  Clock, 
  Dumbbell, 
  TrendingUp, 
  Search,
  ChevronRight
} from "lucide-react";
import { motion } from "framer-motion";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

const createWorkoutSchema = z.object({
  name: z.string().min(1, "Name is required"),
  notes: z.string().optional(),
});

type CreateWorkoutValues = z.infer<typeof createWorkoutSchema>;

export default function WorkoutsList() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const { data: workouts, isLoading } = useListWorkouts();
  
  const createWorkout = useCreateWorkout();

  const form = useForm<CreateWorkoutValues>({
    resolver: zodResolver(createWorkoutSchema),
    defaultValues: {
      name: `Workout - ${format(new Date(), 'MMM d, yyyy')}`,
      notes: "",
    },
  });

  const onSubmit = (values: CreateWorkoutValues) => {
    createWorkout.mutate({ data: values }, {
      onSuccess: (newWorkout) => {
        queryClient.invalidateQueries({ queryKey: getListWorkoutsQueryKey() });
        setIsCreateOpen(false);
        form.reset();
        setLocation(`/workouts/${newWorkout.id}`);
      }
    });
  };

  const filteredWorkouts = workouts?.filter(w => 
    w.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (w.notes && w.notes.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">Training Log</h1>
          <p className="text-muted-foreground">View and manage your past workouts.</p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0 uppercase tracking-wider font-bold">
              <Plus className="mr-2 h-5 w-5" /> Start Workout
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="uppercase tracking-wider">New Workout Session</DialogTitle>
              <DialogDescription>
                Start a new training session. You can add exercises and sets once created.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Workout Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Upper Body Power" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="How are you feeling today?" 
                          className="resize-none" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter className="pt-4">
                  <Button type="submit" disabled={createWorkout.isPending} className="w-full uppercase tracking-wider font-bold">
                    {createWorkout.isPending ? "Starting..." : "Start Session"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search workouts by name or notes..." 
          className="pl-10 max-w-md"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : filteredWorkouts && filteredWorkouts.length > 0 ? (
        <div className="space-y-4">
          {filteredWorkouts.map((workout, index) => (
            <motion.div
              key={workout.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link href={`/workouts/${workout.id}`}>
                <Card className="hover:border-primary/50 transition-colors cursor-pointer group hover-elevate">
                  <CardContent className="p-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                            {workout.name}
                          </h3>
                          {!workout.endedAt && (
                            <span className="bg-primary/20 text-primary text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded">
                              In Progress
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center text-sm text-muted-foreground gap-x-4 gap-y-2 pt-2">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(workout.startedAt), 'MMM d, yyyy • h:mm a')}
                          </span>
                          {workout.durationMinutes ? (
                            <span className="flex items-center gap-1.5">
                              <Clock className="h-4 w-4" />
                              {workout.durationMinutes} min
                            </span>
                          ) : null}
                          <span className="flex items-center gap-1.5">
                            <Dumbbell className="h-4 w-4" />
                            {workout.totalSets} sets
                          </span>
                          <span className="flex items-center gap-1.5">
                            <TrendingUp className="h-4 w-4" />
                            {workout.totalVolume.toLocaleString()} kg
                          </span>
                        </div>
                        {workout.notes && (
                          <p className="text-sm text-muted-foreground line-clamp-1 pt-2">
                            {workout.notes}
                          </p>
                        )}
                      </div>
                      <div className="hidden sm:flex shrink-0 h-10 w-10 items-center justify-center rounded-full bg-muted group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <ChevronRight className="h-5 w-5" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-muted/30 rounded-lg border border-dashed">
          <Dumbbell className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-bold">No workouts found</h3>
          <p className="text-muted-foreground max-w-sm mx-auto mt-2 mb-6">
            {searchTerm ? "Try adjusting your search terms." : "You haven't logged any workouts yet. Start a new session to begin tracking your progress."}
          </p>
          {!searchTerm && (
            <Button onClick={() => setIsCreateOpen(true)} className="uppercase font-bold tracking-wider">
              Start Your First Workout
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
