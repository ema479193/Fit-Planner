import { useState, useMemo } from "react";
import { useRoute, useLocation, Link } from "wouter";
import { 
  useGetWorkout,
  useUpdateWorkout,
  useDeleteWorkout,
  useFinishWorkout,
  useAddSet,
  useUpdateSet,
  useDeleteSet,
  useListExercises,
  getGetWorkoutQueryKey,
  getListWorkoutsQueryKey,
  getGetStatsSummaryQueryKey,
  getGetWeeklyVolumeQueryKey,
  getGetMuscleGroupBreakdownQueryKey,
  getGetStreakQueryKey,
  getGetRecentActivityQueryKey,
  getGetPersonalRecordsQueryKey
} from "@workspace/api-client-react";
import type { WorkoutSetWithExercise } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  ArrowLeft, 
  Clock, 
  Dumbbell, 
  TrendingUp, 
  Check, 
  MoreVertical, 
  Trash2, 
  Edit2, 
  Plus,
  Search,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const updateWorkoutSchema = z.object({
  name: z.string().min(1, "Name is required"),
  notes: z.string().optional().nullable(),
});

type UpdateWorkoutValues = z.infer<typeof updateWorkoutSchema>;

const addSetSchema = z.object({
  exerciseId: z.string().min(1, "Exercise is required"),
  reps: z.coerce.number().min(1, "Reps must be at least 1"),
  weight: z.coerce.number().min(0, "Weight cannot be negative"),
  rpe: z.coerce.number().min(1).max(10).optional().nullable(),
});

type AddSetValues = z.infer<typeof addSetSchema>;

// Set Row Component
function SetRow({ 
  set, 
  onDelete, 
  onUpdate 
}: { 
  set: WorkoutSetWithExercise; 
  onDelete: (id: string) => void;
  onUpdate: (id: string, data: any) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [reps, setReps] = useState(set.reps.toString());
  const [weight, setWeight] = useState(set.weight.toString());
  const [rpe, setRpe] = useState(set.rpe?.toString() || "");

  const handleSave = () => {
    onUpdate(set.id, {
      reps: Number(reps),
      weight: Number(weight),
      rpe: rpe ? Number(rpe) : null
    });
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") {
      setIsEditing(false);
      setReps(set.reps.toString());
      setWeight(set.weight.toString());
      setRpe(set.rpe?.toString() || "");
    }
  };

  if (isEditing) {
    return (
      <div className="grid grid-cols-[1fr_2fr_2fr_1fr_auto] gap-2 items-center py-2 px-4 bg-muted/50 rounded-md">
        <span className="text-sm font-bold text-muted-foreground w-8 text-center">{set.setNumber}</span>
        <Input 
          type="number" 
          value={weight} 
          onChange={(e) => setWeight(e.target.value)} 
          onKeyDown={handleKeyDown}
          className="h-8 text-center" 
          autoFocus
        />
        <Input 
          type="number" 
          value={reps} 
          onChange={(e) => setReps(e.target.value)} 
          onKeyDown={handleKeyDown}
          className="h-8 text-center" 
        />
        <Input 
          type="number" 
          value={rpe} 
          onChange={(e) => setRpe(e.target.value)} 
          onKeyDown={handleKeyDown}
          placeholder="-" 
          className="h-8 text-center" 
        />
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10" onClick={handleSave}>
            <Check className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setIsEditing(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[1fr_2fr_2fr_1fr_auto] gap-2 items-center py-2 px-4 hover:bg-muted/50 rounded-md group transition-colors">
      <span className="text-sm font-bold text-muted-foreground w-8 text-center">{set.setNumber}</span>
      <span className="text-sm font-medium text-center">{set.weight} kg</span>
      <span className="text-sm font-medium text-center">{set.reps}</span>
      <span className="text-sm font-medium text-center text-muted-foreground">{set.rpe || "-"}</span>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setIsEditing(true)}>
          <Edit2 className="h-3.5 w-3.5" />
        </Button>
        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(set.id)}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export default function WorkoutDetail() {
  const [, params] = useRoute("/workouts/:id");
  const [, setLocation] = useLocation();
  const id = params?.id;
  const queryClient = useQueryClient();

  const [isEditMetaOpen, setIsEditMetaOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [exerciseSearchOpen, setExerciseSearchOpen] = useState(false);

  const { data: workout, isLoading } = useGetWorkout(id || "", { 
    query: { enabled: !!id, queryKey: getGetWorkoutQueryKey(id || "") } 
  });
  const { data: exercises } = useListExercises();

  const updateWorkout = useUpdateWorkout();
  const deleteWorkout = useDeleteWorkout();
  const finishWorkout = useFinishWorkout();
  const addSet = useAddSet();
  const updateSet = useUpdateSet();
  const deleteSet = useDeleteSet();

  const updateForm = useForm<UpdateWorkoutValues>({
    resolver: zodResolver(updateWorkoutSchema),
    defaultValues: {
      name: "",
      notes: "",
    },
  });

  const addSetForm = useForm<AddSetValues>({
    resolver: zodResolver(addSetSchema),
    defaultValues: {
      exerciseId: "",
      reps: 0,
      weight: 0,
      rpe: null,
    },
  });

  // Setup form when workout loads
  if (workout && updateForm.getValues("name") === "") {
    updateForm.reset({
      name: workout.name,
      notes: workout.notes || "",
    });
  }

  // Group sets by exercise
  const setsByExercise = useMemo(() => {
    if (!workout?.sets) return [];
    
    const grouped: Record<string, { exerciseName: string, muscleGroup: string, sets: WorkoutSetWithExercise[] }> = {};
    
    workout.sets.forEach(set => {
      if (!grouped[set.exerciseId]) {
        grouped[set.exerciseId] = {
          exerciseName: set.exerciseName,
          muscleGroup: set.muscleGroup,
          sets: []
        };
      }
      grouped[set.exerciseId].sets.push(set);
    });

    // Sort exercises by the order they first appear
    const exerciseOrder = Array.from(new Set(workout.sets.map(s => s.exerciseId)));
    return exerciseOrder.map(eid => ({
      id: eid,
      ...grouped[eid]
    }));
  }, [workout?.sets]);

  // Actions
  const invalidateAll = () => {
    if (id) queryClient.invalidateQueries({ queryKey: getGetWorkoutQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getListWorkoutsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetWeeklyVolumeQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetMuscleGroupBreakdownQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStreakQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPersonalRecordsQueryKey() });
  };

  const handleUpdateMeta = (values: UpdateWorkoutValues) => {
    if (!id) return;
    updateWorkout.mutate(
      { id, data: values },
      { 
        onSuccess: () => {
          setIsEditMetaOpen(false);
          invalidateAll();
        }
      }
    );
  };

  const handleDeleteWorkout = () => {
    if (!id) return;
    deleteWorkout.mutate(
      { id },
      {
        onSuccess: () => {
          invalidateAll();
          setLocation("/workouts");
        }
      }
    );
  };

  const handleFinishWorkout = () => {
    if (!id) return;
    finishWorkout.mutate(
      { id },
      { onSuccess: () => invalidateAll() }
    );
  };

  const handleAddSet = (values: AddSetValues) => {
    if (!id) return;
    addSet.mutate(
      { id, data: values },
      {
        onSuccess: () => {
          invalidateAll();
          // Keep the form mostly the same to quickly add another set
          // but maybe clear RPE or increment something if needed.
          // Leaving it as is is great for logging sets of the same weight/reps.
        }
      }
    );
  };

  const handleUpdateSet = (setId: string, data: any) => {
    if (!id) return;
    updateSet.mutate(
      { id, setId, data },
      { onSuccess: () => invalidateAll() }
    );
  };

  const handleDeleteSet = (setId: string) => {
    if (!id) return;
    deleteSet.mutate(
      { id, setId },
      { onSuccess: () => invalidateAll() }
    );
  };

  if (isLoading || !workout) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48 mb-6" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const isFinished = !!workout.endedAt;

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/workouts">
            <Button variant="ghost" size="icon" className="shrink-0">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
              {workout.name}
              {!isFinished && (
                <span className="bg-primary/20 text-primary text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded align-middle">
                  In Progress
                </span>
              )}
            </h1>
            <div className="flex text-sm text-muted-foreground gap-3 mt-1">
              <span>{format(new Date(workout.startedAt), 'MMM d, yyyy • h:mm a')}</span>
              {workout.durationMinutes && (
                <>
                  <span>•</span>
                  <span>{workout.durationMinutes} min</span>
                </>
              )}
            </div>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setIsEditMetaOpen(true)}>
              <Edit2 className="mr-2 h-4 w-4" /> Edit Details
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setIsDeleteDialogOpen(true)} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" /> Delete Workout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-muted/40 border-dashed">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <Dumbbell className="h-5 w-5 text-muted-foreground mb-2" />
            <div className="text-2xl font-bold">{workout.totalSets}</div>
            <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Total Sets</div>
          </CardContent>
        </Card>
        <Card className="bg-muted/40 border-dashed">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <TrendingUp className="h-5 w-5 text-muted-foreground mb-2" />
            <div className="text-2xl font-bold">{workout.totalVolume.toLocaleString()}</div>
            <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Volume (kg)</div>
          </CardContent>
        </Card>
        <Card className="bg-muted/40 border-dashed col-span-2 md:col-span-2">
          <CardContent className="p-4">
            <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground mb-1">Notes</div>
            <p className="text-sm min-h-[40px] italic">
              {workout.notes || <span className="text-muted-foreground/50">No notes recorded.</span>}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sets List */}
      <div className="space-y-6">
        {setsByExercise.length === 0 ? (
          <div className="text-center py-16 bg-muted/20 border border-dashed rounded-lg">
            <Dumbbell className="h-10 w-10 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="font-bold text-lg">No sets logged yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto mb-4">
              Add your first set below to start logging this session.
            </p>
          </div>
        ) : (
          setsByExercise.map((group) => (
            <Card key={group.id} className="overflow-hidden">
              <CardHeader className="bg-muted/40 py-3 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-bold text-primary">{group.exerciseName}</CardTitle>
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-2 py-1 bg-background rounded-md border">
                    {group.muscleGroup}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="grid grid-cols-[1fr_2fr_2fr_1fr_auto] gap-2 py-2 px-4 bg-muted/10 border-b text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <div className="text-center">Set</div>
                  <div className="text-center">Weight (kg)</div>
                  <div className="text-center">Reps</div>
                  <div className="text-center">RPE</div>
                  <div className="w-16"></div>
                </div>
                <div className="p-2 space-y-1">
                  {group.sets.map((set) => (
                    <SetRow 
                      key={set.id} 
                      set={set} 
                      onDelete={handleDeleteSet} 
                      onUpdate={handleUpdateSet} 
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Set Form */}
      {!isFinished && (
        <Card className="border-primary/20 shadow-sm">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" /> Log Set
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...addSetForm}>
              <form onSubmit={addSetForm.handleSubmit(handleAddSet)} className="space-y-4">
                <FormField
                  control={addSetForm.control}
                  name="exerciseId"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Exercise</FormLabel>
                      <Popover open={exerciseSearchOpen} onOpenChange={setExerciseSearchOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn(
                                "justify-between font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value && exercises
                                ? exercises.find(
                                    (e) => e.id === field.value
                                  )?.name
                                : "Select exercise"}
                              <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="p-0 w-[300px]" align="start">
                          <Command>
                            <CommandInput placeholder="Search exercise..." />
                            <CommandList>
                              <CommandEmpty>No exercise found.</CommandEmpty>
                              <CommandGroup>
                                {exercises?.map((exercise) => (
                                  <CommandItem
                                    value={exercise.name}
                                    key={exercise.id}
                                    onSelect={() => {
                                      addSetForm.setValue("exerciseId", exercise.id);
                                      setExerciseSearchOpen(false);
                                    }}
                                  >
                                    <div className="flex flex-col">
                                      <span>{exercise.name}</span>
                                      <span className="text-xs text-muted-foreground">{exercise.muscleGroup}</span>
                                    </div>
                                    <Check
                                      className={cn(
                                        "ml-auto h-4 w-4",
                                        exercise.id === field.value
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={addSetForm.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight (kg)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.5" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addSetForm.control}
                    name="reps"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reps</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addSetForm.control}
                    name="rpe"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>RPE (Opt)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            value={field.value || ""} 
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={addSet.isPending || !addSetForm.watch("exerciseId")} 
                  className="w-full uppercase tracking-wider font-bold"
                >
                  {addSet.isPending ? "Logging..." : "Log Set"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Finish CTA */}
      {!isFinished && (
        <div className="pt-8">
          <Button 
            size="lg" 
            variant="secondary" 
            className="w-full uppercase font-black tracking-widest bg-primary text-primary-foreground hover:bg-primary/90 h-14 text-lg border border-primary-foreground/20"
            onClick={handleFinishWorkout}
            disabled={finishWorkout.isPending}
          >
            {finishWorkout.isPending ? "Finishing..." : "Finish Workout"}
          </Button>
        </div>
      )}

      {/* Dialogs */}
      <Dialog open={isEditMetaOpen} onOpenChange={setIsEditMetaOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-wider">Edit Workout Details</DialogTitle>
          </DialogHeader>
          <Form {...updateForm}>
            <form onSubmit={updateForm.handleSubmit(handleUpdateMeta)} className="space-y-4">
              <FormField
                control={updateForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Workout Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={updateForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea className="resize-none h-24" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="submit" disabled={updateWorkout.isPending} className="w-full uppercase tracking-wider font-bold">
                  Save Changes
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="uppercase tracking-wider">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{workout.name}" and all of its associated sets. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="uppercase tracking-wider font-bold">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteWorkout} 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 uppercase tracking-wider font-bold"
            >
              {deleteWorkout.isPending ? "Deleting..." : "Delete Workout"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
