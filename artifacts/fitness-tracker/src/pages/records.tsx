import { useGetPersonalRecords } from "@workspace/api-client-react";
import { Trophy, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Records() {
  const { data: records, isLoading } = useGetPersonalRecords();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  };

  // Group records by muscle group for better presentation
  const groupedRecords = records?.reduce((acc, record) => {
    if (!acc[record.muscleGroup]) {
      acc[record.muscleGroup] = [];
    }
    acc[record.muscleGroup].push(record);
    return acc;
  }, {} as Record<string, typeof records>);

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight flex items-center gap-3">
          <Trophy className="h-8 w-8 text-primary" /> 
          Hall of Records
        </h1>
        <p className="text-muted-foreground">Your all-time best performances across all exercises.</p>
      </div>

      {isLoading ? (
        <div className="space-y-8 mt-8">
          {[1, 2].map(i => (
            <div key={i} className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map(j => <Skeleton key={j} className="h-24 w-full" />)}
              </div>
            </div>
          ))}
        </div>
      ) : records && records.length > 0 && groupedRecords ? (
        <div className="space-y-10 mt-8">
          {Object.entries(groupedRecords).sort(([a], [b]) => a.localeCompare(b)).map(([muscleGroup, groupRecords]) => (
            <div key={muscleGroup} className="space-y-4">
              <h2 className="text-xl font-bold uppercase tracking-wider text-muted-foreground border-b pb-2 flex items-center gap-2">
                {muscleGroup}
              </h2>
              
              <motion.div 
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                variants={container}
                initial="hidden"
                animate="show"
              >
                {groupRecords.map(pr => (
                  <motion.div key={pr.exerciseId} variants={item}>
                    <Card className="hover:border-primary/50 transition-colors bg-gradient-to-br from-card to-muted/20">
                      <CardContent className="p-5">
                        <div className="flex justify-between items-start mb-4">
                          <h3 className="font-bold leading-tight pr-4">{pr.exerciseName}</h3>
                          <TrendingUp className="h-5 w-5 text-primary shrink-0" />
                        </div>
                        <div className="flex items-end justify-between">
                          <div>
                            <div className="text-3xl font-black text-primary tracking-tight">
                              {pr.weight} <span className="text-sm font-bold text-muted-foreground">kg</span>
                            </div>
                            <div className="text-sm font-medium">
                              for {pr.reps} {pr.reps === 1 ? 'rep' : 'reps'}
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                            {format(new Date(pr.achievedAt), 'MMM d, yyyy')}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-muted/30 rounded-lg border border-dashed mt-8">
          <Trophy className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-bold">No records yet</h3>
          <p className="text-muted-foreground max-w-sm mx-auto mt-2">
            Log some workouts and sets. Your heaviest lifts will automatically appear here.
          </p>
        </div>
      )}
    </div>
  );
}
