import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import UserLayout from "./pages/user/UserLayout";
import AccountOverview from "./pages/user/AccountOverview";
import RequestFunds from "./pages/user/RequestFunds";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminUserDetail from "./pages/admin/AdminUserDetail";

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute role="user" />}>
          <Route path="/dashboard" element={<UserLayout />}>
            <Route index element={<AccountOverview />} />
            <Route path="requests" element={<RequestFunds />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/users/:id" element={<AdminUserDetail />} />
        </Route>

        <Route path="/" element={<HomeRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
