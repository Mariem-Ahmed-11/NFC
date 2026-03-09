import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./components/DashboardLayout";
import TodayAttendance from "./pages/TodayAttendance";
import History from "./pages/History";
import Analytics from "./pages/Analytics";
import AbsenceNotifications from "./pages/AbsenceNotifications";
import LiveMonitor from "./pages/LiveMonitor";
import StudentProfile from "./pages/StudentProfile";
import LiveScreen from "./pages/LiveScreen";
import AbsencePrediction from "./pages/AbsencePrediction";
import LiveAbsenceScan from "./pages/LiveAbsenceScan";
import BehaviorScore from "./pages/BehaviorScore";
import SchoolMap from "./pages/SchoolMap";
import AttendanceReplay from "./pages/AttendanceReplay";
import SmartInsights from "./pages/SmartInsights";
import EmergencyMode from "./pages/EmergencyMode";
import ParentNotifications from "./pages/ParentNotifications";
import Gamification from "./pages/Gamification";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import { useAuth } from "./hooks/use-auth";

const queryClient = new QueryClient();

const AppRoutes = () => {
  const { isAuthenticated, login, logout } = useAuth();

  if (!isAuthenticated) {
    return <Login onLogin={login} />;
  }

  return (
    <Routes>
      <Route element={<DashboardLayout onLogout={logout} />}>
        <Route path="/" element={<Navigate to="/today" replace />} />
        <Route path="/today" element={<TodayAttendance />} />
        <Route path="/history" element={<History />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/monitor" element={<LiveMonitor />} />
        <Route path="/notifications" element={<AbsenceNotifications />} />
        <Route path="/student/:studentId" element={<StudentProfile />} />
        <Route path="/prediction" element={<AbsencePrediction />} />
        <Route path="/absence-scan" element={<LiveAbsenceScan />} />
        <Route path="/behavior" element={<BehaviorScore />} />
        <Route path="/school-map" element={<SchoolMap />} />
        <Route path="/replay" element={<AttendanceReplay />} />
        <Route path="/insights" element={<SmartInsights />} />
        <Route path="/emergency" element={<EmergencyMode />} />
        <Route path="/parent-notify" element={<ParentNotifications />} />
        <Route path="/gamification" element={<Gamification />} />
      </Route>
      <Route path="/live-screen" element={<LiveScreen />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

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
