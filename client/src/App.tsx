import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "./hooks/use-auth";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Wallet from "@/pages/wallet";
import Loans from "@/pages/loans";
import P2P from "@/pages/p2p";
import Transactions from "@/pages/transactions";
import Profile from "@/pages/profile";
import Settings from "@/pages/settings";
import LoanQueue from "@/pages/admin/loan-queue";
import KycApprovals from "@/pages/admin/kyc-approvals";
import Coupons from "@/pages/admin/coupons";
import NotFound from "@/pages/not-found";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";

function AuthenticatedLayout({ children, user }: { children: React.ReactNode; user: any }) {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-50 font-inter antialiased">
      <Sidebar />
      <div className="lg:pl-64">
        <Header user={user} />
        <main className="p-4 lg:p-6 space-y-6 min-h-screen">
          {children}
        </main>
      </div>
    </div>
  );
}

function Router() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-white">Loading...</div>
    </div>;
  }
  
  if (!user) {
    return <Login />;
  }
  
  return (
    <AuthenticatedLayout user={user}>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/wallet" component={Wallet} />
        <Route path="/p2p" component={P2P} />
        <Route path="/loans" component={Loans} />
        <Route path="/transactions" component={Transactions} />
        <Route path="/profile" component={Profile} />
        <Route path="/settings" component={Settings} />
        <Route path="/admin/loans" component={LoanQueue} />
        <Route path="/admin/kyc" component={KycApprovals} />
        <Route path="/admin/coupons" component={Coupons} />
        <Route component={NotFound} />
      </Switch>
    </AuthenticatedLayout>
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
