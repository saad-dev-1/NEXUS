import { Navigate } from "react-router-dom";
import { useAuth } from "../context/authcontext";
import ProtectedRoute from "./protectedroute";

// Admin pages: guests go to login, customers go home.
export default function AdminRoute({ children }) {
  const { user } = useAuth();

  return (
    <ProtectedRoute>
      {user?.is_admin ? children : <Navigate to="/" replace />}
    </ProtectedRoute>
  );
}
