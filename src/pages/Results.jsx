import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

export default function Results() {
  const { editionId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [edition, setEdition] = useState(null);
  const [results, setResults] = useState([]);
  const [votes, setVotes] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedQuestion, setSelectedQuestion] = useState(0);
  const [revealedIndex, setRevealedIndex] = useState(null);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    async function load() {
      const edSnap = await getDoc(doc(db, "editions", editionId));
      if (!edSnap.exists()) return navigate("/dashboard");
      const ed = { id: edSnap.id, ...edSnap.data() };
      if (ed.status !== "closed") return navigate("/dashboard");
      setEdition(ed);

      const usersSnap = await getDocs(collection(db, "users"));
      const allMembers = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMembers(allMembers);

      const votesSnap = await getDocs(collection(db, "editions", editionId, "votes"));
      const allVotes = votesSnap.docs.map(d => ({ voterId: d.id, ...d.data() }));
      setVotes(allVotes);

      const n = allMembers.filter(m => ed.participants?.includes(m.id)).length;
      const computed = ed.questions.map((question, qi) => {
        const scores = {};
        ed.participants?.forEach(pid => { scores[pid] = 0; });
        allVotes.forEach(vote => {
          const ranking = vote.rankings?.[qi] || [];
          ranking.forEach((memberId, idx) => {
            if (scores[memberId] !== undefined) scores[memberId] += (n - idx);
          });
        });
        const sorted = Object.entries(scores)
          .sort((a, b) => b[1] - a[1])
          .map(([id, pts]) => ({ id, pts, member: allMembers.find(m => m.id === id) }));
        return { question, sorted };
      });
      setResults(computed);
      setLoading(false);
    }
    load();
  }, [editionId]);

  function getMemberName(id) {
    return members.find(m => m.id === id)?.displayName || "Inconnu";
  }

  function getInitials(name) {
    return name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";
  }

  function handleReveal(idx) {
    if (animating) return;
    setAnimating(true);
    setRevealedIndex(revealedIndex === idx ? null : idx);
    setTimeout(() => setAnimating(false), 800);
  }

  // Calcul du récap par membre pour l'onglet vue globale
  function getMemberOverview() {
    const overview = {};
    edition?.participants?.forEach(pid => {
      overview[pid] = { wins: 0, podiums: 0, categories: [] };
    });
    results.forEach(({ question, sorted }) => {
      sorted.forEach(({ id, pts }, rank) => {
        if (!overview[id]) return;
        if (rank === 0) {
          overview[id].wins++;
          overview[id].categories.push({ question, rank: 1, pts });
        } else if (rank < 3) {
          overview[id].podiums++;
          overview[id].categories.push({ question, rank: rank + 1, pts });
        }
      });
    });
    return Object.entries(overview)
      .map(([id, data]) => ({ id, member: members.find(m => m.id === id), ...data }))
      .sort((a, b) => b.wins - a.wins || b.podiums - a.podiums);
  }

  const podiumColors = [
    { bg: "bg-yellow-400/20", border: "border-yellow-400/40", text: "text-yellow-400", label: "1er", height: "h-24" },
    { bg: "bg-gray-400/20", border: "border-gray-400/40", text: "text-gray-300", label: "2e", height: "h-16" },
    { bg: "bg-amber-600/20", border: "border-amber-600/40", text: "text-amber-600", label: "3e", height: "h-12" },
  ];

  const rankColors = ["text-yellow-400", "text-gray-300", "text-amber-600"];
  const rankBg = ["bg-yellow-400/10", "bg-gray-400/10", "bg-amber-600/10"];
  const rankBorder = ["border-yellow-400/40", "border-gray-400/40", "border-amber-600/40"];
  const rankLabel = ["1er", "2e", "3e"];

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Chargement...</p>
    </div>
  );

  const memberOverview = getMemberOverview();

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">{edition?.title}</h1>
          <p className="text-gray-400 mt-1">{results.length} catégories · {votes.length} votants</p>
        </div>

        <div className="flex gap-2 mb-8 bg-gray-900 rounded-xl p-1 border border-gray-800">
          <button
            onClick={() => setActiveTab("overview")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${activeTab === "overview" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"}`}
          >
            Vue globale
          </button>
          <button
            onClick={() => setActiveTab("results")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${activeTab === "results" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"}`}
          >
            Podiums
          </button>
          <button
            onClick={() => setActiveTab("detail")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${activeTab === "detail" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"}`}
          >
            Détail des votes
          </button>
        </div>

        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {memberOverview.slice(0, 3).map((m, idx) => (
                <div key={m.id} className={`bg-gray-900 rounded-2xl border p-5 ${idx === 0 ? "border-yellow-400/30" : "border-gray-800"}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${rankBg[idx]} border ${rankBorder[idx]}`}>
                      <span className={rankColors[idx]}>{getInitials(m.member?.displayName)}</span>
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{m.member?.displayName}</p>
                      <p className={`text-xs font-bold ${rankColors[idx]}`}>{rankLabel[idx]} de l'édition</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-800 rounded-xl p-3 text-center">
                      <p className="text-xl font-bold text-white">{m.wins}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Victoire{m.wins > 1 ? "s" : ""}</p>
                    </div>
                    <div className="bg-gray-800 rounded-xl p-3 text-center">
                      <p className="text-xl font-bold text-white">{m.wins + m.podiums}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Podium{m.wins + m.podiums > 1 ? "s" : ""}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
              <h2 className="text-sm font-semibold text-gray-400 mb-4">Classement général de l'édition</h2>
              <div className="space-y-2">
                {memberOverview.map((m, idx) => (
                  <div key={m.id} className={`flex items-center gap-3 rounded-xl px-4 py-3 ${idx < 3 ? "bg-gray-800" : "bg-gray-800/40"}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${idx < 3 ? `${rankBg[idx]} border ${rankBorder[idx]}` : "bg-gray-700/50"}`}>
                      <span className={idx < 3 ? rankColors[idx] : "text-gray-500"}>
                        {idx < 3 ? rankLabel[idx] : idx + 1}
                      </span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-indigo-600/20 flex items-center justify-center text-xs font-semibold text-indigo-400 flex-shrink-0">
                      {getInitials(m.member?.displayName)}
                    </div>
                    <span className="flex-1 text-white text-sm font-medium">{m.member?.displayName || "Inconnu"}</span>
                    <div className="flex items-center gap-3">
                      <div className="text-center">
                        <p className="text-sm font-bold text-yellow-400">{m.wins}</p>
                        <p className="text-xs text-gray-600">victoire{m.wins > 1 ? "s" : ""}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-bold text-gray-300">{m.wins + m.podiums}</p>
                        <p className="text-xs text-gray-600">podium{m.wins + m.podiums > 1 ? "s" : ""}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
              <h2 className="text-sm font-semibold text-gray-400 mb-4">Récap par catégorie</h2>
              <div className="space-y-3">
                {results.map(({ question, sorted }, qi) => {
                  const winner = sorted[0];
                  const second = sorted[1];
                  const third = sorted[2];
                  return (
                    <div key={qi} className="bg-gray-800 rounded-xl px-4 py-3">
                      <p className="text-xs text-gray-500 mb-2">Q{qi + 1} — {question}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        {[winner, second, third].map((entry, rank) => {
                          if (!entry) return null;
                          return (
                            <div key={rank} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${rankBg[rank]} border ${rankBorder[rank]}`}>
                              <span className={`text-xs font-bold ${rankColors[rank]}`}>{rankLabel[rank]}</span>
                              <span className="text-xs text-white font-medium">
                                {entry.member?.displayName?.split(" ")[0]}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === "results" && (
          <div className="space-y-4">
            {results.map(({ question, sorted }, qi) => (
              <div key={qi} className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
                <button
                  onClick={() => handleReveal(revealedIndex === qi ? null : qi)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-800/50 transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-indigo-400 bg-indigo-600/10 border border-indigo-500/20 px-2 py-1 rounded-full">
                      Q{qi + 1}
                    </span>
                    <h2 className="text-white font-semibold text-left">{question}</h2>
                  </div>
                  <svg
                    className={`w-5 h-5 text-gray-500 transition-transform ${revealedIndex === qi ? "rotate-180" : ""}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {revealedIndex === qi && (
                  <div className="px-6 pb-6">
                    <div className="flex items-end justify-center gap-4 mb-6 pt-4">
                      {[sorted[1], sorted[0], sorted[2]].map((entry, displayIdx) => {
                        const realIdx = displayIdx === 0 ? 1 : displayIdx === 1 ? 0 : 2;
                        const style = podiumColors[realIdx];
                        if (!entry) return <div key={displayIdx} className="w-24" />;
                        const initials = getInitials(entry.member?.displayName);
                        return (
                          <div
                            key={entry.id}
                            className="flex flex-col items-center gap-2"
                            style={{ animation: `podiumRise 0.6s ease-out ${realIdx * 0.15}s both` }}
                          >
                            <div className={`w-10 h-10 rounded-full ${style.bg} border ${style.border} flex items-center justify-center text-sm font-bold ${style.text}`}>
                              {initials}
                            </div>
                            <span className="text-xs text-gray-300 font-medium text-center max-w-16 truncate">
                              {entry.member?.displayName?.split(" ")[0]}
                            </span>
                            <div className={`w-20 ${style.height} ${style.bg} border ${style.border} rounded-t-xl flex items-center justify-center`}>
                              <span className={`text-lg font-bold ${style.text}`}>{style.label}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="space-y-2 mt-4">
                      {sorted.map(({ id, pts, member }, idx) => (
                        <div key={id} className={`flex items-center gap-3 rounded-xl px-4 py-2.5 ${idx < 3 ? "bg-gray-800" : "bg-gray-800/40"}`}>
                          <span className={`text-sm font-bold w-5 text-center ${idx === 0 ? "text-yellow-400" : idx === 1 ? "text-gray-300" : idx === 2 ? "text-amber-600" : "text-gray-600"}`}>
                            {idx + 1}
                          </span>
                          <div className="w-7 h-7 rounded-full bg-indigo-600/20 flex items-center justify-center text-xs font-semibold text-indigo-400">
                            {getInitials(member?.displayName)}
                          </div>
                          <span className="flex-1 text-white text-sm">{member?.displayName || "Inconnu"}</span>
                          <span className="text-sm text-gray-500">{pts} pts</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <style>{`
              @keyframes podiumRise {
                from { opacity: 0; transform: translateY(30px); }
                to { opacity: 1; transform: translateY(0); }
              }
            `}</style>
          </div>
        )}

        {activeTab === "detail" && (
          <div>
            <div className="flex gap-2 flex-wrap mb-6">
              {edition?.questions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedQuestion(idx)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition border ${selectedQuestion === idx ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-700 text-gray-400 hover:bg-gray-800"}`}
                >
                  Q{idx + 1}
                </button>
              ))}
            </div>
            <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
              <h2 className="text-lg font-bold text-white mb-1">
                {edition?.questions[selectedQuestion]}
              </h2>
              <p className="text-sm text-gray-500 mb-6">Classement de chaque votant</p>
              <div className="space-y-5">
                {votes.map(vote => {
                  const voterName = getMemberName(vote.voterId);
                  const ranking = vote.rankings?.[selectedQuestion] || [];
                  return (
                    <div key={vote.voterId} className="bg-gray-800 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-7 h-7 rounded-full bg-indigo-600/20 flex items-center justify-center text-xs font-semibold text-indigo-400">
                          {getInitials(voterName)}
                        </div>
                        <span className="text-sm font-semibold text-white">{voterName}</span>
                        <span className="text-xs text-gray-500 ml-1">a classé :</span>
                      </div>
                      <div className="space-y-1.5">
                        {ranking.map((memberId, idx) => (
                          <div key={memberId} className="flex items-center gap-3">
                            <span className="text-xs text-gray-600 w-4 text-right">{idx + 1}.</span>
                            <div className="w-5 h-5 rounded-full bg-gray-700 flex items-center justify-center" style={{minWidth:"20px"}}>
                              <span className="text-gray-400" style={{fontSize:"9px"}}>{getInitials(getMemberName(memberId))}</span>
                            </div>
                            <span className="text-sm text-gray-300">{getMemberName(memberId)}</span>
                            {idx === 0 && <span className="text-xs text-yellow-400 ml-auto">1er choix</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => navigate("/dashboard")}
          className="mt-6 w-full py-3 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 transition font-semibold"
        >
          Retour au dashboard
        </button>
      </div>
    </div>
  );
}