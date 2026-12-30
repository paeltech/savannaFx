import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import DashboardOrRedirectAdmin from "@/components/auth/DashboardOrRedirectAdmin";
import DashboardFeature from "./pages/DashboardFeature";
import TradeWithSavanna from "./pages/TradeWithSavanna";
import Signals from "./pages/Signals";
import CoursePage from "./pages/Course";
import OneOnOne from "./pages/OneOnOne";
import EventsPage from "./pages/Events";
import Tips from "./pages/Tips";
import EventDetails from "./pages/EventDetails";
import Sentiment from "./pages/Sentiment";
import Enquiry from "./pages/Enquiry";
import LotSize from "./pages/LotSize";
import Collaborations from "./pages/Collaborations";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import TradeAnalysis from "./pages/TradeAnalysis";
import NotificationPreferences from "./pages/NotificationPreferences";
import Notifications from "./pages/Notifications";
import Login from "./pages/Login";
import SignupPage from "@/components/auth-layout/SignupPage";
import Privacy from "./pages/Privacy";
import About from "./pages/About";
import Brokers from "./pages/Brokers";
import OfferingPage from "./pages/Offering";
import { ABOUT_PATH, BROKERS_PATH, OFFERINGS } from "@/components/landing/content";
import DeleteAccount from "./pages/DeleteAccount";
import SupabaseSessionProvider from "@/components/auth/SupabaseSessionProvider";
import RequireAuth from "@/components/auth/RequireAuth";
import RequireAdmin from "@/components/auth/RequireAdmin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminEnquiries from "./pages/admin/AdminEnquiries";
import AdminCollaborations from "./pages/admin/AdminCollaborations";
import AdminTradeAnalyses from "./pages/admin/AdminTradeAnalyses";
import AdminPurchases from "./pages/admin/AdminPurchases";
import AdminSentiment from "./pages/admin/AdminSentiment";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminActivity from "./pages/admin/AdminActivity";
import AdminEvents from "./pages/admin/AdminEvents";
import AdminSignals from "./pages/admin/AdminSignals";
import AdminTips from "./pages/admin/AdminTips";
import DebugAdmin from "./pages/DebugAdmin";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <SupabaseSessionProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path={ABOUT_PATH} element={<About />} />
            <Route path={BROKERS_PATH} element={<Brokers />} />
            {OFFERINGS.map((o) => (
              <Route key={o.id} path={o.page} element={<OfferingPage key={o.id} id={o.id} />} />
            ))}
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="/dashboard" element={<RequireAuth><DashboardOrRedirectAdmin /></RequireAuth>} />
            <Route path="/dashboard/trade-with-savanna" element={<RequireAuth><TradeWithSavanna /></RequireAuth>} />
            <Route path="/dashboard/signals" element={<RequireAuth><Signals /></RequireAuth>} />
            <Route path="/dashboard/signals/:signalId" element={<RequireAuth><Signals /></RequireAuth>} />
            <Route path="/dashboard/course" element={<RequireAuth><CoursePage /></RequireAuth>} />
            <Route path="/dashboard/one-on-one" element={<RequireAuth><OneOnOne /></RequireAuth>} />
            <Route path="/dashboard/events" element={<RequireAuth><EventsPage /></RequireAuth>} />
            <Route path="/dashboard/events/:eventId" element={<RequireAuth><EventDetails /></RequireAuth>} />
            <Route path="/dashboard/sentiment" element={<RequireAuth><Sentiment /></RequireAuth>} />
            <Route path="/dashboard/enquiry" element={<RequireAuth><Enquiry /></RequireAuth>} />
            <Route path="/dashboard/lot-size" element={<RequireAuth><LotSize /></RequireAuth>} />
            <Route path="/dashboard/collaborations" element={<RequireAuth><Collaborations /></RequireAuth>} />
            <Route path="/dashboard/trade-analysis" element={<RequireAuth><TradeAnalysis /></RequireAuth>} />
            <Route path="/dashboard/trade-analysis/:analysisId" element={<RequireAuth><TradeAnalysis /></RequireAuth>} />
            <Route path="/dashboard/tips" element={<RequireAuth><Tips /></RequireAuth>} />
            <Route path="/dashboard/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
            <Route path="/dashboard/notification-preferences" element={<RequireAuth><NotificationPreferences /></RequireAuth>} />
            <Route path="/dashboard/delete-account" element={<RequireAuth><DeleteAccount /></RequireAuth>} />
            <Route path="/dashboard/:section" element={<RequireAuth><DashboardFeature /></RequireAuth>} />
            {/* Admin Routes */}
            <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
            <Route path="/admin/enquiries" element={<RequireAdmin><AdminEnquiries /></RequireAdmin>} />
            <Route path="/admin/collaborations" element={<RequireAdmin><AdminCollaborations /></RequireAdmin>} />
            <Route path="/admin/trade-analyses" element={<RequireAdmin><AdminTradeAnalyses /></RequireAdmin>} />
            <Route path="/admin/trade-analyses/:analysisId" element={<RequireAdmin><AdminTradeAnalyses /></RequireAdmin>} />
            <Route path="/admin/purchases" element={<RequireAdmin><AdminPurchases /></RequireAdmin>} />
            <Route path="/admin/sentiment" element={<RequireAdmin><AdminSentiment /></RequireAdmin>} />
            <Route path="/admin/users" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
            <Route path="/admin/activity" element={<RequireAdmin><AdminActivity /></RequireAdmin>} />
            <Route path="/admin/events" element={<RequireAdmin><AdminEvents /></RequireAdmin>} />
            <Route path="/admin/events/:eventId" element={<RequireAdmin><AdminEvents /></RequireAdmin>} />
            <Route path="/admin/signals" element={<RequireAdmin><AdminSignals /></RequireAdmin>} />
            <Route path="/admin/signals/:signalId" element={<RequireAdmin><AdminSignals /></RequireAdmin>} />
            <Route path="/admin/tips" element={<RequireAdmin><AdminTips /></RequireAdmin>} />
            <Route path="/debug-admin" element={<RequireAuth><DebugAdmin /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </SupabaseSessionProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;