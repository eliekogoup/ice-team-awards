import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

export default function Stats() {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [editions, setEditions] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState(null);

  useEffect(() => {
    async function load() {
      const usersSnap = await getDocs(collection(db, "users"));
      const allMembers = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMembers(allMembers);

      const edSnap = await getDocs(collection(db, "editions"));
      const closedEditions = edSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(e => e.status === "closed");
      setEditions(closedEditions);

      const memberStats = {};
      allMembers.forEach(m => {
        memberStats[m.id] = {
          id: m.id,
          displayName: m.displayName,
          totalWins: 0,
          totalPodiums: 0,
          totalEditions: 0,
          wins: [],
          podiums: [],
          scoreByEdition: [],
        };
      });

      for (const edition of closedEditions) {
        const votesSnap = await getDocs(collection(db, "editions", edition.id, "votes"));
        const votes = votesSnap.docs.map(d => ({ voterId: d.id, ...d.data() }));
        const participants = edition.participants || [];
        const n = participants.length;

        const editionScores = {};
        participants.forEach(pid => { editionScores[pid] = {}; });

        edition.questions?.forEach((question, qi) => {
          const scores = {};
          participants.forEach(pid => { scores[pid] = 0; });
          votes.forEach(vote => {
            const ranking = vote.rankings?.[qi] || [];
            ranking.forEach((memberId, idx) => {
              if (scores[memberId] !== undefined) scores[memberId] += (n - idx);
            });
          });

          const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
          sorted.forEach(([pid, pts], rank) => {
            if (!editionScores[pid]) editionScores[pid] = {};
            editionScores[pid][qi] = { pts, rank, question };
          });

          if (sorted[0] && memberStats[sorted[0][0]]) {
            memberStats[sorted[0][0]].totalWins++;
            memberStats[sorted[0][0]].wins.push({ edition: edition.title, question });
          }
          sorted.slice(0, 3).forEach(([pid], rank) => {
            if (memberStats[pid]) {
              memberStats[pid].totalPodiums++;
              memberStats[pid].podiums.push({ edition: edition.title, question, rank: rank + 1 });
            }
          });
        });

        participants.forEach(pid => {
          if (memberStats[pid]) {
            memberStats[pid].totalEditions++;
            const totalPts = Object.values(editionScores[pid] || {}).reduce((sum, v) => sum + v.pts, 0);
            memberStats[pid].scoreByEdition.push({ edition: edition.title, pts: totalPts });
          }
        });
      }

      const sorted = Object.values(memberStats)
        .filter(m => m.totalEditions > 0)
        .sort((a, b) => b.totalWins - a.totalWins || b.totalPodiums - a.totalPodiums);
      setStats(sorted);
      setSelectedMember(sorted[0]?.id || null);
      setLoading(false);
    }
    load();
  }, []);

  function getInitials(name) {
    return name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";
  }

  const rankColors = ["text-yellow-400", "text-gray-300", "text-amber-600"];
  const rankBg = ["bg-yellow-400/10", "bg-gray-400/10", "bg-amber-600/10"];
  const rankLabel = ["1er", "2e", "3e"];

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Chargement...</p>
    </div>
  );

  if (stats.length === 0) return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <p className="text-gray-400">Aucune édition clôturée pour le moment.</p>
      </div>
    </div>
  );

  const selected = stats.find(s => s.id === selectedMember);

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Statistiques</h1>
          <p className="text-gray-400 mt-1">
            {editions.length} édition{editions.length > 1 ? "s" : ""} clôturée{editions.length > 1 ? "s" : ""}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {stats.slice(0, 3).map((m, idx) => (
            <div key={m.id} className={`bg-gray-900 rounded-2xl border p-5 ${idx === 0 ? "border-yellow-400/30" : "border-gray-800"}`}>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${rankBg[idx]} border ${idx === 0 ? "border-yellow-400/40" : idx === 1 ? "border-gray-400/40" : "border-amber-600/40"}`}>
                  <span className={rankColors[idx]}>{getInitials(m.displayName)}</span>
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{m.displayName}</p>
                  <p className={`text-xs font-bold ${rankColors[idx]}`}>{rankLabel[idx]} au classement</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-gray-800 rounded-xl p-2 text-center">
                  <p className="text-lg font-bold text-white">{m.totalWins}</p>
                  <p className="text-xs text-gray-500">Victoires</p>
                </div>
                <div className="bg-gray-800 rounded-xl p-2 text-center">
                  <p className="text-lg font-bold text-white">{m.totalPodiums}</p>
                  <p className="text-xs text-gray-500">Podiums</p>
                </div>
                <div className="bg-gray-800 rounded-xl p-2 text-center">
                  <p className="text-lg font-bold text-white">{m.totalEditions}</p>
                  <p className="text-xs text-gray-500">Éditions</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <h2 className="text-sm font-semibold text-gray-400 mb-3">Tous les membres</h2>
            <div className="space-y-2">
              {stats.map((m, idx) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedMember(m.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition text-left ${selectedMember === m.id ? "bg-indigo-600/20 border border-indigo-500/30" : "bg-gray-900 border border-gray-800 hover:bg-gray-800"}`}
                >
                  <div className="w-8 h-8 rounded-full bg-indigo-600/20 flex items-center justify-center text-xs font-semibold text-indigo-400 flex-shrink-0">
                    {getInitials(m.displayName)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{m.displayName}</p>
                    <p className="text-gray-500 text-xs">{m.totalWins} victoire{m.totalWins > 1 ? "s" : ""}</p>
                  </div>
                  {idx < 3 && (
                    <span className={`text-xs font-bold ${rankColors[idx]}`}>{rankLabel[idx]}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {selected && (
            <div className="md:col-span-2">
              <h2 className="text-sm font-semibold text-gray-400 mb-3">Fiche de {selected.displayName}</h2>

              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-4 text-center">
                  <p className="text-2xl font-bold text-yellow-400">{selected.totalWins}</p>
                  <p className="text-xs text-gray-500 mt-1">Victoires</p>
                </div>
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-4 text-center">
                  <p className="text-2xl font-bold text-gray-300">{selected.totalPodiums}</p>
                  <p className="text-xs text-gray-500 mt-1">Podiums</p>
                </div>
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-4 text-center">
                  <p className="text-2xl font-bold text-indigo-400">{selected.totalEditions}</p>
                  <p className="text-xs text-gray-500 mt-1">Éditions</p>
                </div>
              </div>

              {selected.wins.length > 0 && (
                <div className="bg-gray-900 rounded-2xl border border-gray-800 p-5 mb-4">
                  <h3 className="text-sm font-semibold text-yellow-400 mb-3">Catégories remportées</h3>
                  <div className="space-y-2">
                    {selected.wins.map((w, i) => (
                      <div key={i} className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-2.5">
                        <svg className="w-4 h-4 text-yellow-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        <div>
                          <p className="text-white text-sm">{w.question}</p>
                          <p className="text-gray-500 text-xs">{w.edition}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.podiums.length > 0 && (
                <div className="bg-gray-900 rounded-2xl border border-gray-800 p-5">
                  <h3 className="text-sm font-semibold text-gray-400 mb-3">Historique des podiums</h3>
                  <div className="space-y-2">
                    {selected.podiums.map((p, i) => (
                      <div key={i} className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-2.5">
                        <span className={`text-sm font-bold w-8 text-center ${rankColors[p.rank - 1]}`}>
                          {rankLabel[p.rank - 1]}
                        </span>
                        <div>
                          <p className="text-white text-sm">{p.question}</p>
                          <p className="text-gray-500 text-xs">{p.edition}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}