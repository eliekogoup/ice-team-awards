import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Vote from "./pages/Vote";
import Results from "./pages/Results";
import Profile from "./pages/Profile";
import Stats from "./pages/Stats";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminEdition from "./pages/admin/AdminEdition";
import AdminUsers from "./pages/admin/AdminUsers";

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
}

function AdminRoute({ children }) {
  const { profile } = useAuth();
  return profile?.role === "admin" ? children : <Navigate to="/dashboard" />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/vote/:editionId" element={<PrivateRoute><Vote /></PrivateRoute>} />
      <Route path="/results/:editionId" element={<PrivateRoute><Results /></PrivateRoute>} />
      <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
      <Route path="/stats" element={<PrivateRoute><Stats /></PrivateRoute>} />
      <Route path="/admin" element={<PrivateRoute><AdminRoute><AdminDashboard /></AdminRoute></PrivateRoute>} />
      <Route path="/admin/edition/:editionId" element={<PrivateRoute><AdminRoute><AdminEdition /></AdminRoute></PrivateRoute>} />
      <Route path="/admin/users" element={<PrivateRoute><AdminRoute><AdminUsers /></AdminRoute></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
}