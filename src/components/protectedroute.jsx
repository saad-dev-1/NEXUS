import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/authcontext";

// Wrap any page that needs a logged-in user.
// Sends guests to /login and brings them back afterwards.
export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const redirect = location.pathname + location.search;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }

  return children;
}
