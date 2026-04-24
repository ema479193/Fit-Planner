import { useRoute, Link } from "wouter";
import { useGetExercise, getGetExerciseQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, Dumbbell, Activity, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function ExerciseDetail() {
  const [, params] = useRoute("/exercises/:id");
  const id = params?.id;

  const { data: exercise, isLoading } = useGetExercise(id || "", {
    query: { enabled: !!id, queryKey: getGetExerciseQueryKey(id || "") }
  });

  if (isLoading || !exercise) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48 mb-6" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/exercises">
          <Button variant="ghost" size="icon" className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight flex items-center gap-3">
            {exercise.name}
            {exercise.isCustom && (
              <Badge variant="secondary" className="uppercase font-bold tracking-wider text-[10px]">
                Custom
              </Badge>
            )}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-muted/40 border-dashed">
          <CardContent className="p-6 flex flex-col justify-center items-center text-center space-y-2">
            <Target className="h-8 w-8 text-primary mb-2" />
            <div className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Primary Focus</div>
            <div className="text-2xl font-black">{exercise.muscleGroup}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-muted/40 border-dashed">
          <CardContent className="p-6 flex flex-col justify-center items-center text-center space-y-2">
            <Dumbbell className="h-8 w-8 text-primary mb-2" />
            <div className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Equipment Required</div>
            <div className="text-2xl font-black">{exercise.equipment}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Instructions & Form Cues</div>
          {exercise.instructions ? (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="whitespace-pre-wrap">{exercise.instructions}</p>
            </div>
          ) : (
            <p className="text-muted-foreground italic">No instructions provided for this exercise.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
