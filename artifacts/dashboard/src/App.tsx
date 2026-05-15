import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Layout from "@/components/Layout";
import LoginPage      from "@/pages/Login";
import AnalyticsPage  from "@/pages/Analytics";
import AiUsersPage    from "@/pages/AiUsers";
import FilesPage      from "@/pages/Files";
import FormGenPage    from "@/pages/FormGenerator";
import ApiKeysPage    from "@/pages/ApiKeys";
import AuditLogsPage  from "@/pages/AuditLogs";
import QueryLogsPage  from "@/pages/QueryLogs";
import AdminUsersPage from "@/pages/AdminUsers";
import WhatsappPage   from "@/pages/Whatsapp";
import NotFound       from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10_000 } },
});

function ProtectedApp() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) return <Redirect to="/login" />;

  return (
    <Layout>
      <Switch>
        <Route path="/"            component={AnalyticsPage}  />
        <Route path="/ai-users"    component={AiUsersPage}    />
        <Route path="/files"       component={FilesPage}      />
        <Route path="/form-gen"    component={FormGenPage}    />
        <Route path="/api-keys"    component={ApiKeysPage}    />
        <Route path="/audit-logs"  component={AuditLogsPage}  />
        <Route path="/query-logs"  component={QueryLogsPage}  />
        <Route path="/admin-users" component={AdminUsersPage} />
        <Route path="/whatsapp"    component={WhatsappPage}   />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function AppRouter() {
  const { isAuthenticated } = useAuth();
  return (
    <Switch>
      <Route path="/login">
        {isAuthenticated ? <Redirect to="/" /> : <LoginPage />}
      </Route>
      <Route>
        <ProtectedApp />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRouter />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
