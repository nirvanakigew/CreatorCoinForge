import { Route, Switch, Router, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Home from "@/pages/Home";
import Explore from "@/pages/Explore";
import Create from "@/pages/Create";
import Trade from "@/pages/Trade";
import Dashboard from "@/pages/Dashboard";
import Search from "@/pages/Search";
import Activity from "@/pages/Activity";
import Profile from "@/pages/Profile";
import Coin from "@/pages/Coin";
import Creators from "@/pages/Creators";
import TokenDetails from "@/pages/TokenDetails"; // Import the new TokenDetails component
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/explore" component={Explore} />
      <Route path="/create" component={Create} />
      <Route path="/coin/:contractAddress" component={Coin} />
      <Route path="/token/:contractAddress" component={TokenDetails} />
      <Route path="/trade/:address" component={Trade} />
      <Route path="/token/:address">
        {(params) => <Redirect to={`/trade/${params.address}`} />}
      </Route>
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/search" component={Search} />
      <Route path="/activity" component={Activity} />
      <Route path="/profile" component={Profile} />
      <Route path="/creators" component={Creators} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <QueryClientProvider client={queryClient}>
          <AppRouter />
        </QueryClientProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}

export default App;