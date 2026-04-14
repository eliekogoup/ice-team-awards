import { useEffect, useState } from "react";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function Dashboard() {
  const { user } = useAuth();
  const [editions, setEditions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchEditions() {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      const participations = userDoc.data()?.participations || [];
      if (participations.length === 0) { setLoading(false); return; }
      const snap = await getDocs(collection(db, "editions"));
      const all = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(e => participations.includes(e.id));
      setEditions(all);
      setLoading(false);
    }
    fetchEditions();
  }, [user]);

  const statusLabel = { open: "Votes ouverts", closed: "Terminée", draft: "À venir" };
  const statusColor = { open: "bg-green-500/10 text-green-400 border-green-500/20", closed: "bg-gray-500/10 text-gray-400 border-gray-500/20", draft: "bg-amber-500/10 text-amber-400 border-amber-500/20" };

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold text-white mb-2">Mes éditions</h1>
        <p className="text-gray-400 mb-8">Retrouve toutes les sessions auxquelles tu participes.</p>

        {loading && <p className="text-gray-500">Chargement...</p>}
        {!loading && editions.length === 0 && (
          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-10 text-center">
            <p className="text-gray-400">Tu n'as pas encore été invité à une édition.</p>
          </div>
        )}

        <div className="grid gap-4">
          {editions.map(edition => (
            <div key={edition.id} className="bg-gray-900 rounded-2xl border border-gray-800 p-6 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-white font-semibold">{edition.title}</h2>
                  <span className={`text-xs px-2 py-1 rounded-full border ${statusColor[edition.status]}`}>
                    {statusLabel[edition.status]}
                  </span>
                </div>
                <p className="text-sm text-gray-500">{edition.questions?.length || 0} catégories de vote</p>
              </div>
              <div>
                {edition.status === "open" && (
                  <Link to={`/vote/${edition.id}`} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition">
                    Voter
                  </Link>
                )}
                {edition.status === "closed" && (
                  <Link to={`/results/${edition.id}`} className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-white text-sm font-semibold transition">
                    Voir les résultats
                  </Link>
                )}
                {edition.status === "draft" && (
                  <span className="px-4 py-2 rounded-xl bg-gray-800 text-gray-500 text-sm">
                    Bientôt
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}