
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";

import Dashboard from "./pages/customer/Dashboard";
import MyTickets from "./pages/customer/MyTickets";
import TicketDetails from "./pages/customer/TicketDetails";
import CreateTicket from "./pages/customer/CreateTicket";
import MyComplaints from "./pages/customer/MyComplaints";
import ComplaintDetails from "./pages/customer/ComplaintDetails";
import KnowledgeBase from "./pages/customer/KnowledgeBase";
import ArticleDetails from "./pages/customer/ArticleDetails";
import FAQ from "./pages/customer/FAQ";

import AgentDashboard from "./pages/agent/Dashboard";
import PendingComplaints from "./pages/agent/PendingComplaints";
import AgentMyTickets from "./pages/agent/MyTickets";

import AdminDashboard from "./pages/admin/AdminDashboard";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";


// Returns the correct dashboard based on the logged-in user's role.
function getDashboardPath(role) {
  switch (role) {
    case "ADMIN":
      return "/admin-dashboard";
    case "AGENT":
      return "/agent-dashboard";
    case "CUSTOMER":
      return "/dashboard";
    default:
      return "/login";
  }
}

// Protects routes based on authentication and user role.
function ProtectedRoute({ allowedRoles, children }) {
  const token = localStorage.getItem("access_token");
  const role = localStorage.getItem("user_role");

  if (!token || !role) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={getDashboardPath(role)} replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Customer routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-tickets"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <MyTickets />
            </ProtectedRoute>
          }
        />

        {/* Shared ticket details: Customer, Agent and Admin */}
        <Route
          path="/tickets/:ticketId"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER", "AGENT", "ADMIN"]}>
              <TicketDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/create-ticket"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <CreateTicket />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-complaints"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <MyComplaints />
            </ProtectedRoute>
          }
        />

        <Route
          path="/complaints/:complaintId"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <ComplaintDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/knowledge-base"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <KnowledgeBase />
            </ProtectedRoute>
          }
        />

        <Route
          path="/knowledge-base/:articleId"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <ArticleDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/faq"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <FAQ />
            </ProtectedRoute>
          }
        />

        {/* Agent routes */}
        <Route
          path="/agent-dashboard"
          element={
            <ProtectedRoute allowedRoles={["AGENT"]}>
              <AgentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/agent/pending-complaints"
          element={
            <ProtectedRoute allowedRoles={["AGENT"]}>
              <PendingComplaints />
            </ProtectedRoute>
          }
        />

        <Route
          path="/agent/my-tickets"
          element={
            <ProtectedRoute allowedRoles={["AGENT"]}>
              <AgentMyTickets />
            </ProtectedRoute>
          }
        />

        {/* Admin routes */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
