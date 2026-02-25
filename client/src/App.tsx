import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import LeadsPage from "@/pages/leads";
import LeadDetailPage from "@/pages/lead-detail";
import DealsPage from "@/pages/deals";
import DealDetailPage from "@/pages/deal-detail";
import AccountsPage from "@/pages/accounts";
import OnboardingPage from "@/pages/onboarding";
import ReportsPage from "@/pages/reports";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";

const sidebarStyle = {
  "--sidebar-width": "15rem",
  "--sidebar-width-icon": "3.5rem",
};

function InternalLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full overflow-hidden">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background flex-shrink-0">
            <SidebarTrigger data-testid="button-sidebar-toggle" className="flex-shrink-0" />
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-medium text-muted-foreground">Theraxis</span>
              <span className="text-muted-foreground/40">/</span>
              <span className="text-sm font-semibold text-foreground">Internal Sales</span>
            </div>
          </header>
          <main className="flex-1 overflow-hidden">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/internal/leads" />
      </Route>
      <Route path="/internal">
        <Redirect to="/internal/leads" />
      </Route>
      <Route path="/internal/leads">
        <InternalLayout><LeadsPage /></InternalLayout>
      </Route>
      <Route path="/internal/leads/:id">
        {(params) => <InternalLayout><LeadDetailPage /></InternalLayout>}
      </Route>
      <Route path="/internal/deals">
        <InternalLayout><DealsPage /></InternalLayout>
      </Route>
      <Route path="/internal/deals/:id">
        {(params) => <InternalLayout><DealDetailPage /></InternalLayout>}
      </Route>
      <Route path="/internal/accounts">
        <InternalLayout><AccountsPage /></InternalLayout>
      </Route>
      <Route path="/internal/onboarding">
        <InternalLayout><OnboardingPage /></InternalLayout>
      </Route>
      <Route path="/internal/reports">
        <InternalLayout><ReportsPage /></InternalLayout>
      </Route>
      <Route path="/internal/settings">
        <InternalLayout><SettingsPage /></InternalLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
