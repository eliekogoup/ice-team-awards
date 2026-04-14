import { Link, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await signOut(auth);
    navigate("/login");
  }

  const initials = profile?.displayName?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";

  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3l14 9-14 9V3z" />
              </svg>
            </div>
            <span className="text-white font-bold text-sm">Ice Team Awards</span>
          </Link>
          <Link to="/stats" className="text-sm text-gray-400 hover:text-white transition">
            Statistiques
          </Link>
          {profile?.role === "admin" && (
            <Link to="/admin" className="text-sm text-gray-400 hover:text-white transition">
              Administration
            </Link>
          )}
        </div>
        <div className="flex items-center gap-4">
          <Link to="/profile" className="w-8 h-8 rounded-full bg-indigo-600/20 flex items-center justify-center text-xs font-semibold text-indigo-400 hover:bg-indigo-600/40 transition">
            {initials}
          </Link>
          <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-white transition">
            Déconnexion
          </button>
        </div>
      </div>
    </nav>
  );
}