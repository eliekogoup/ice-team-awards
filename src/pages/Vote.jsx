import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, setDoc, collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

export default function Vote() {
  const { editionId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [edition, setEdition] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [rankings, setRankings] = useState({});
  const [existingVote, setExistingVote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      const edSnap = await getDoc(doc(db, "editions", editionId));
      if (!edSnap.exists()) return navigate("/dashboard");
      const ed = { id: edSnap.id, ...edSnap.data() };
      setEdition(ed);

      const usersSnap = await getDocs(collection(db, "users"));
      let members = usersSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(u => ed.participants?.includes(u.id));
      if (!ed.allowSelfVote) members = members.filter(u => u.id !== user.uid);
      setParticipants(members);

      const voteSnap = await getDoc(doc(db, "editions", editionId, "votes", user.uid));
      if (voteSnap.exists()) {
        const existingRankings = voteSnap.data().rankings;
        setExistingVote(voteSnap.data());
        setRankings(existingRankings);
      } else {
        const initRankings = {};
        ed.questions.forEach((_, i) => { initRankings[i] = members.map(m => m.id); });
        setRankings(initRankings);
      }
      setLoading(false);
    }
    load();
  }, [editionId, user]);

  function moveUp(questionIdx, memberIdx) {
    if (memberIdx === 0) return;
    const newR = [...rankings[questionIdx]];
    [newR[memberIdx - 1], newR[memberIdx]] = [newR[memberIdx], newR[memberIdx - 1]];
    setRankings({ ...rankings, [questionIdx]: newR });
  }

  function moveDown(questionIdx, memberIdx) {
    const arr = rankings[questionIdx];
    if (memberIdx === arr.length - 1) return;
    const newR = [...arr];
    [newR[memberIdx], newR[memberIdx + 1]] = [newR[memberIdx + 1], newR[memberIdx]];
    setRankings({ ...rankings, [questionIdx]: newR });
  }

  async function handleSubmit() {
    setSaving(true);
    await setDoc(doc(db, "editions", editionId, "votes", user.uid), {
      voterId: user.uid,
      rankings,
      submittedAt: new Date()
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => navigate("/dashboard"), 1500);
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Chargement...</p>
    </div>
  );

  if (saved) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-white font-semibold text-lg">Votes enregistrés !</p>
        <p className="text-gray-400 text-sm mt-1">Redirection en cours...</p>
      </div>
    </div>
  );

  if (!edition) return null;
  const question = edition.questions[currentQ];
  const currentRanking = rankings[currentQ] || [];
  const isLast = currentQ === edition.questions.length - 1;

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-xl mx-auto px-6 py-10">

        {existingVote && (
          <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3">
            <svg className="w-5 h-5 text-amber-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <p className="text-amber-400 text-sm">
              Tu as déjà voté pour cette édition. Tu peux modifier tes votes tant qu'elle n'est pas clôturée.
            </p>
          </div>
        )}

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">Question {currentQ + 1} / {edition.questions.length}</span>
            <span className="text-sm text-indigo-400 font-medium">{edition.title}</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-1.5">
            <div
              className="bg-indigo-600 h-1.5 rounded-full transition-all"
              style={{ width: `${((currentQ + 1) / edition.questions.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-1">{question}</h2>
          <p className="text-sm text-gray-500 mb-6">Classe les membres du plus au moins.</p>

          <div className="space-y-2">
            {currentRanking.map((memberId, idx) => {
              const member = participants.find(p => p.id === memberId);
              if (!member) return null;
              const initials = member.displayName?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
              return (
                <div key={memberId} className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-3">
                  <span className="text-lg font-bold text-gray-600 w-6 text-center">{idx + 1}</span>
                  <div className="w-8 h-8 rounded-full bg-indigo-600/20 flex items-center justify-center text-xs font-semibold text-indigo-400">
                    {initials}
                  </div>
                  <span className="flex-1 text-white text-sm font-medium">{member.displayName}</span>
                  <div className="flex flex-col gap-1">
                    <button onClick={() => moveUp(currentQ, idx)} className="text-gray-500 hover:text-white transition p-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    <button onClick={() => moveDown(currentQ, idx)} className="text-gray-500 hover:text-white transition p-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex gap-3">
          {currentQ > 0 && (
            <button
              onClick={() => setCurrentQ(currentQ - 1)}
              className="flex-1 py-3 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 transition font-semibold"
            >
              Précédent
            </button>
          )}
          {!isLast ? (
            <button
              onClick={() => setCurrentQ(currentQ + 1)}
              className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition font-semibold"
            >
              Suivant
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-500 text-white transition font-semibold disabled:opacity-50"
            >
              {saving ? "Envoi en cours..." : existingVote ? "Mettre à jour mes votes" : "Soumettre mes votes"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}