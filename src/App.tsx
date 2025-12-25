import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import Index from "./pages/Index";
import Customers from "./pages/Customers";
import JobOrders from "./pages/JobOrders";
import Invoices from "./pages/Invoices";
import Payments from "./pages/Payments";
import Receivables from "./pages/Receivables";
import OperationalCosts from "./pages/OperationalCosts";
import ActivityReports from "./pages/ActivityReports";
import ProfitLoss from "./pages/ProfitLoss";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function AppRoutes() {
  const location = useLocation();
  
  return (
    <AppLayout currentPath={location.pathname}>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/job-orders" element={<JobOrders />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/receivables" element={<Receivables />} />
        <Route path="/operational-costs" element={<OperationalCosts />} />
        <Route path="/activity-reports" element={<ActivityReports />} />
        <Route path="/profit-loss" element={<ProfitLoss />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppLayout>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
