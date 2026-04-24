import { useState } from "react";
import { Link } from "wouter";
import { 
  useListExercises, 
  useCreateExercise,
  useDeleteExercise,
  getListExercisesQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Dumbbell, 
  Plus, 
  Search,
  Trash2,
  Filter
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

const MUSCLE_GROUPS = [
  "Chest", "Back", "Shoulders", "Legs", "Arms", "Core", "Full Body", "Cardio"
];

const createExerciseSchema = z.object({
  name: z.string().min(1, "Name is required"),
  muscleGroup: z.string().min(1, "Muscle group is required"),
  equipment: z.string().min(1, "Equipment is required"),
  instructions: z.string().optional().nullable(),
});

type CreateExerciseValues = z.infer<typeof createExerciseSchema>;

export default function ExercisesList() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMuscle, setFilterMuscle] = useState<string | "All">("All");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: exercises, isLoading } = useListExercises();
  const createExercise = useCreateExercise();
  const deleteExercise = useDeleteExercise();

  const form = useForm<CreateExerciseValues>({
    resolver: zodResolver(createExerciseSchema),
    defaultValues: {
      name: "",
      muscleGroup: "",
      equipment: "Barbell",
      instructions: "",
    },
  });

  const onSubmit = (values: CreateExerciseValues) => {
    createExercise.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExercisesQueryKey() });
        setIsCreateOpen(false);
        form.reset();
      }
    });
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deleteExercise.mutate({ id: deleteId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExercisesQueryKey() });
        setDeleteId(null);
      }
    });
  };

  const filteredExercises = exercises?.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMuscle = filterMuscle === "All" || ex.muscleGroup === filterMuscle;
    return matchesSearch && matchesMuscle;
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">Exercise Library</h1>
          <p className="text-muted-foreground">Manage your movements and create custom variations.</p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0 uppercase tracking-wider font-bold">
              <Plus className="mr-2 h-5 w-5" /> New Exercise
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="uppercase tracking-wider">Create Custom Exercise</DialogTitle>
              <DialogDescription>
                Add a specific movement or variation to your library.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Exercise Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Deficit Deadlift" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="muscleGroup"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Muscle Group</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {MUSCLE_GROUPS.map(mg => (
                              <SelectItem key={mg} value={mg}>{mg}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="equipment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Equipment</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Barbell">Barbell</SelectItem>
                            <SelectItem value="Dumbbell">Dumbbell</SelectItem>
                            <SelectItem value="Machine">Machine</SelectItem>
                            <SelectItem value="Cable">Cable</SelectItem>
                            <SelectItem value="Bodyweight">Bodyweight</SelectItem>
                            <SelectItem value="Kettlebell">Kettlebell</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="instructions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes / Instructions (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Form cues, setup instructions..." 
                          className="resize-none" 
                          {...field} 
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter className="pt-4">
                  <Button type="submit" disabled={createExercise.isPending} className="w-full uppercase tracking-wider font-bold">
                    {createExercise.isPending ? "Creating..." : "Create Exercise"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search exercises..." 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={filterMuscle} onValueChange={setFilterMuscle}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <span><SelectValue placeholder="Filter by group" /></span>
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Muscle Groups</SelectItem>
            {MUSCLE_GROUPS.map(mg => (
              <SelectItem key={mg} value={mg}>{mg}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : filteredExercises && filteredExercises.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {filteredExercises.map((exercise, index) => (
              <motion.div
                key={exercise.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="h-full flex flex-col hover:border-primary/50 transition-colors group">
                  <CardContent className="p-5 flex flex-col flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <Link href={`/exercises/${exercise.id}`} className="font-bold text-lg leading-tight hover:text-primary transition-colors hover:underline">
                        {exercise.name}
                      </Link>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 ml-2"
                        onClick={(e) => {
                          e.preventDefault();
                          setDeleteId(exercise.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <div className="flex gap-2 mb-4">
                      <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 font-bold uppercase tracking-wider text-[10px]">
                        {exercise.muscleGroup}
                      </Badge>
                      <Badge variant="outline" className="text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                        {exercise.equipment}
                      </Badge>
                      {exercise.isCustom && (
                        <Badge variant="outline" className="bg-muted text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                          Custom
                        </Badge>
                      )}
                    </div>
                    
                    {exercise.instructions ? (
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-auto">
                        {exercise.instructions}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground/50 italic mt-auto">
                        No instructions provided.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="text-center py-20 bg-muted/30 rounded-lg border border-dashed">
          <Dumbbell className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-bold">No exercises found</h3>
          <p className="text-muted-foreground max-w-sm mx-auto mt-2">
            Try adjusting your search or filter, or create a new custom exercise to add it to your library.
          </p>
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="uppercase tracking-wider">Delete Exercise?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this exercise? This will not delete past sets that used this exercise, but it will be removed from your library.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="uppercase tracking-wider font-bold">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete} 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 uppercase tracking-wider font-bold"
            >
              {deleteExercise.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
