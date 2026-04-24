import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";

// Pages
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import WorkoutsList from "@/pages/workouts/index";
import WorkoutDetail from "@/pages/workouts/detail";
import ExercisesList from "@/pages/exercises/index";
import ExerciseDetail from "@/pages/exercises/detail";
import Records from "@/pages/records";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/workouts" component={WorkoutsList} />
        <Route path="/workouts/:id" component={WorkoutDetail} />
        <Route path="/exercises" component={ExercisesList} />
        <Route path="/exercises/:id" component={ExerciseDetail} />
        <Route path="/records" component={Records} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
