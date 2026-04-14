import { useEffect, useState } from "react";
import { collection, getDocs, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase";
import Navbar from "../../components/Navbar";
import { Link } from "react-router-dom";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  async function fetchUsers() {
    const snap = await getDocs(collection(db, "users"));
    setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  useEffect(() => { fetchUsers(); }, []);

  async function toggleRole(uid, currentRole) {
    const newRole = currentRole === "admin" ? "member" : "admin";
    if (!confirm(`Changer le rôle en "${newRole}" ?`)) return;
    await updateDoc(doc(db, "users", uid), { role: newRole });
    fetchUsers();
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link to="/admin" className="text-sm text-gray-500 hover:text-white transition flex items-center gap-1 mb-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Retour
            </Link>
            <h1 className="text-2xl font-bold text-white">Utilisateurs</h1>
            <p className="text-gray-400 mt-1">{users.length} compte{users.length > 1 ? "s" : ""} enregistré{users.length > 1 ? "s" : ""}</p>
          </div>
        </div>

        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-4 mb-4">
          <p className="text-sm text-amber-400/80">
            Pour créer un compte, utilise la console Firebase → Authentication → Ajouter un utilisateur. Reviens ensuite ici pour lui assigner son nom.
          </p>
        </div>

        {loading && <p className="text-gray-500">Chargement...</p>}

        <div className="space-y-3">
          {users.map(u => {
            const initials = u.displayName?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";
            return (
              <div key={u.id} className="bg-gray-900 rounded-2xl border border-gray-800 p-5 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-indigo-600/20 flex items-center justify-center text-sm font-semibold text-indigo-400">
                  {initials}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">{u.displayName || "Sans nom"}</p>
                  <p className="text-gray-500 text-sm">{u.email}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full border ${u.role === "admin" ? "bg-purple-500/10 text-purple-400 border-purple-500/20" : "bg-gray-700/50 text-gray-400 border-gray-700"}`}>
                  {u.role === "admin" ? "Admin" : "Membre"}
                </span>
                <button
                  onClick={() => toggleRole(u.id, u.role)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-700 text-gray-400 hover:bg-gray-800 transition"
                >
                  Changer rôle
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}