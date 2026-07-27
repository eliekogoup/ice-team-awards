import { useEffect, useState } from "react";
import { collection, getDocs, addDoc, deleteDoc, doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";

export default function AdminDashboard() {
  const [editions, setEditions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [duplicating, setDuplicating] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [titleDrafts, setTitleDrafts] = useState({});

  async function fetchEditions() {
    const snap = await getDocs(collection(db, "editions"));
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
    setEditions(list);
    setTitleDrafts(Object.fromEntries(list.map(e => [e.id, e.title])));
    setLoading(false);
  }

  useEffect(() => { fetchEditions(); }, []);

  async function handleCreate() {
    if (!newTitle.trim()) return;
    setCreating(true);
    await addDoc(collection(db, "editions"), {
      title: newTitle.trim(),
      status: "draft",
      allowSelfVote: false,
      questions: [],
      participants: [],
      createdAt: new Date()
    });
    setNewTitle("");
    setCreating(false);
    fetchEditions();
  }

  async function handleDuplicate(id) {
    setDuplicating(id);
    const snap = await getDoc(doc(db, "editions", id));
    if (!snap.exists()) return;
    const source = snap.data();
    await addDoc(collection(db, "editions"), {
      title: `${source.title} (copie)`,
      status: "draft",
      allowSelfVote: source.allowSelfVote || false,
      questions: source.questions || [],
      participants: [],
      createdAt: new Date()
    });
    setDuplicating(null);
    fetchEditions();
  }

  async function saveTitle(id) {
    const trimmed = (titleDrafts[id] || "").trim();
    const current = editions.find(e => e.id === id);
    if (!trimmed || trimmed === current.title) {
      setTitleDrafts(prev => ({ ...prev, [id]: current.title }));
      return;
    }
    await updateDoc(doc(db, "editions", id), { title: trimmed });
    setEditions(prev => prev.map(e => e.id === id ? { ...e, title: trimmed } : e));
  }

  async function handleDelete(id) {
    if (!confirm("Supprimer cette édition ?")) return;
    await deleteDoc(doc(db, "editions", id));
    fetchEditions();
  }

  const statusLabel = { open: "Votes ouverts", closed: "Terminée", draft: "Brouillon" };
  const statusColor = {
    open: "bg-green-500/10 text-green-400 border-green-500/20",
    closed: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    draft: "bg-amber-500/10 text-amber-400 border-amber-500/20"
  };

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Administration</h1>
            <p className="text-gray-400 mt-1">Gère les éditions et les utilisateurs.</p>
          </div>
          <Link to="/admin/users" className="px-4 py-2 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 transition text-sm font-semibold">
            Gérer les utilisateurs
          </Link>
        </div>

        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-400 mb-3">Nouvelle édition</h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleCreate()}
              placeholder="Ex : Ice Team Awards — Saison 3"
              className="flex-1 px-4 py-3 rounded-xl bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition"
            />
            <button
              onClick={handleCreate}
              disabled={creating || !newTitle.trim()}
              className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition disabled:opacity-50"
            >
              {creating ? "Création..." : "Créer"}
            </button>
          </div>
        </div>

        {loading && <p className="text-gray-500">Chargement...</p>}

        <div className="space-y-3">
          {editions.map(edition => (
            <div key={edition.id} className="bg-gray-900 rounded-2xl border border-gray-800 p-5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <input
                    type="text"
                    value={titleDrafts[edition.id] ?? edition.title}
                    onChange={e => setTitleDrafts(prev => ({ ...prev, [edition.id]: e.target.value }))}
                    onBlur={() => saveTitle(edition.id)}
                    onKeyDown={e => e.key === "Enter" && e.target.blur()}
                    className="text-white font-semibold bg-transparent border border-transparent hover:border-gray-700 focus:border-indigo-500 rounded-lg px-2 py-0.5 -mx-2 focus:outline-none transition"
                  />
                  <span className={`text-xs px-2 py-1 rounded-full border ${statusColor[edition.status]}`}>
                    {statusLabel[edition.status]}
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  {edition.questions?.length || 0} questions · {edition.participants?.length || 0} participants
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/admin/edition/${edition.id}`}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition"
                >
                  Gérer
                </Link>
                <button
                  onClick={() => handleDuplicate(edition.id)}
                  disabled={duplicating === edition.id}
                  className="px-4 py-2 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 text-sm font-semibold transition disabled:opacity-50"
                >
                  {duplicating === edition.id ? "Copie..." : "Dupliquer"}
                </button>
                <button
                  onClick={() => handleDelete(edition.id)}
                  className="px-4 py-2 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/10 text-sm font-semibold transition"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}