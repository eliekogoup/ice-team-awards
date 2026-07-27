import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc, collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import Navbar from "../../components/Navbar";

export default function AdminEdition() {
  const { editionId } = useParams();
  const navigate = useNavigate();
  const [edition, setEdition] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [voterIds, setVoterIds] = useState([]);
  const [newQuestion, setNewQuestion] = useState("");
  const [saving, setSaving] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  async function fetchData() {
    const edSnap = await getDoc(doc(db, "editions", editionId));
    if (!edSnap.exists()) return navigate("/admin");
    const ed = { id: edSnap.id, ...edSnap.data() };
    setEdition(ed);
    setTitleDraft(ed.title || "");

    const usersSnap = await getDocs(collection(db, "users"));
    setAllUsers(usersSnap.docs.map(d => ({ id: d.id, ...d.data() })));

    const votesSnap = await getDocs(collection(db, "editions", editionId, "votes"));
    setVoterIds(votesSnap.docs.map(d => d.id));
  }

  useEffect(() => { fetchData(); }, [editionId]);

  async function saveField(field, value) {
    setSaving(true);
    await updateDoc(doc(db, "editions", editionId), { [field]: value });
    setEdition(prev => ({ ...prev, [field]: value }));
    setSaving(false);
  }

  async function addQuestion() {
    if (!newQuestion.trim()) return;
    const updated = [...(edition.questions || []), newQuestion.trim()];
    await saveField("questions", updated);
    setNewQuestion("");
  }

  async function removeQuestion(idx) {
    const updated = edition.questions.filter((_, i) => i !== idx);
    await saveField("questions", updated);
  }

  async function toggleParticipant(uid) {
    const current = edition.participants || [];
    const updated = current.includes(uid)
      ? current.filter(id => id !== uid)
      : [...current, uid];
    await saveField("participants", updated);

    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);
    const participations = userSnap.data()?.participations || [];
    const newPart = updated.includes(uid)
      ? [...new Set([...participations, editionId])]
      : participations.filter(id => id !== editionId);
    await updateDoc(userRef, { participations: newPart });
  }

  async function setStatus(status) {
    await saveField("status", status);
  }

  async function saveTitle() {
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === edition.title) {
      setTitleDraft(edition.title);
      return;
    }
    await saveField("title", trimmed);
  }

  if (!edition) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Chargement...</p>
    </div>
  );

  const participants = allUsers.filter(u => edition.participants?.includes(u.id));
  const votedCount = participants.filter(u => voterIds.includes(u.id)).length;
  const totalCount = participants.length;
  const allVoted = totalCount > 0 && votedCount === totalCount;

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-6 py-10">
        <button onClick={() => navigate("/admin")} className="text-sm text-gray-500 hover:text-white transition mb-6 flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Retour
        </button>

        <input
          type="text"
          value={titleDraft}
          onChange={e => setTitleDraft(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={e => e.key === "Enter" && e.target.blur()}
          className="text-2xl font-bold text-white mb-1 bg-transparent border border-transparent hover:border-gray-700 focus:border-indigo-500 rounded-xl px-3 py-1 -mx-3 focus:outline-none transition w-full"
        />
        <p className="text-gray-400 mb-8 px-3">Configure cette édition avant d'ouvrir les votes.</p>

        <div className="space-y-6">

          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
            <h2 className="text-sm font-semibold text-gray-400 mb-4">Statut & paramètres</h2>
            <div className="flex flex-wrap gap-3 mb-4">
              {["draft", "open", "closed"].map(s => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition border ${edition.status === s ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-700 text-gray-400 hover:bg-gray-800"}`}
                >
                  {s === "draft" ? "Brouillon" : s === "open" ? "Ouvrir les votes" : "Clôturer"}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <div
                onClick={() => saveField("allowSelfVote", !edition.allowSelfVote)}
                className={`w-10 h-6 rounded-full transition ${edition.allowSelfVote ? "bg-indigo-600" : "bg-gray-700"} relative`}
              >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${edition.allowSelfVote ? "left-5" : "left-1"}`} />
              </div>
              <span className="text-sm text-gray-300">Autoriser le vote pour soi-même</span>
            </label>
          </div>

          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
            <h2 className="text-sm font-semibold text-gray-400 mb-4">Questions ({edition.questions?.length || 0})</h2>
            <div className="flex gap-3 mb-4">
              <input
                type="text"
                value={newQuestion}
                onChange={e => setNewQuestion(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addQuestion()}
                placeholder="Ex : Qui est le plus généreux ?"
                className="flex-1 px-4 py-3 rounded-xl bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition text-sm"
              />
              <button
                onClick={addQuestion}
                disabled={!newQuestion.trim()}
                className="px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition disabled:opacity-50"
              >
                Ajouter
              </button>
            </div>
            <div className="space-y-2">
              {edition.questions?.map((q, idx) => (
                <div key={idx} className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-3">
                  <span className="text-gray-500 text-sm w-5">{idx + 1}.</span>
                  <span className="flex-1 text-white text-sm">{q}</span>
                  <button onClick={() => removeQuestion(idx)} className="text-red-400 hover:text-red-300 transition">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-400">
                Participants ({totalCount})
              </h2>
              {edition.status === "open" && totalCount > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${allVoted ? "bg-green-400" : "bg-amber-400"}`} />
                    <span className={`text-xs font-semibold ${allVoted ? "text-green-400" : "text-amber-400"}`}>
                      {votedCount}/{totalCount} ont voté
                    </span>
                  </div>
                </div>
              )}
            </div>

            {edition.status === "open" && totalCount > 0 && (
              <div className="mb-4">
                <div className="w-full bg-gray-800 rounded-full h-1.5 mb-1">
                  <div
                    className={`h-1.5 rounded-full transition-all ${allVoted ? "bg-green-500" : "bg-amber-500"}`}
                    style={{ width: `${Math.round((votedCount / totalCount) * 100)}%` }}
                  />
                </div>
                {allVoted ? (
                  <p className="text-xs text-green-400 mt-2">
                    Tout le monde a voté — tu peux clôturer l'édition.
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 mt-2">
                    En attente de {totalCount - votedCount} vote{totalCount - votedCount > 1 ? "s" : ""}.
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              {allUsers.map(u => {
                const isIn = edition.participants?.includes(u.id);
                const hasVoted = voterIds.includes(u.id);
                const initials = u.displayName?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
                return (
                  <div key={u.id} className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-600/20 flex items-center justify-center text-xs font-semibold text-indigo-400">
                      {initials}
                    </div>
                    <div className="flex-1">
                      <p className="text-white text-sm font-medium">{u.displayName}</p>
                      <p className="text-gray-500 text-xs">{u.email}</p>
                    </div>
                    {isIn && edition.status === "open" && (
                      <span className={`text-xs px-2 py-1 rounded-full border ${hasVoted ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-amber-500/10 text-amber-400 border-amber-500/20"}`}>
                        {hasVoted ? "A voté" : "En attente"}
                      </span>
                    )}
                    <span className={`text-xs px-2 py-1 rounded-full border ${u.role === "admin" ? "bg-purple-500/10 text-purple-400 border-purple-500/20" : "bg-gray-700/50 text-gray-400 border-gray-700"}`}>
                      {u.role === "admin" ? "Admin" : "Membre"}
                    </span>
                    <button
                      onClick={() => toggleParticipant(u.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${isIn ? "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20" : "bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 hover:bg-indigo-600/20"}`}
                    >
                      {isIn ? "Retirer" : "Inviter"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}