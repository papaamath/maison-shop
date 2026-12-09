import { useEffect, useState } from "react";
import { collection, getDocs, updateDoc, doc } from "firebase/firestore";
import { db } from "../../firebase/config";
import { Link } from "react-router-dom";
import { formatPrix } from "../../utils/format";
import { Sidebar, MobileNav } from "../../components/AdminNav";

function aPrixAchat(p) {
  return p.prixAchat !== undefined && p.prixAchat !== null && Number(p.prixAchat) > 0;
}

function formatDateFr(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("fr-SN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function Marges() {
  const [produits, setProduits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saisie, setSaisie] = useState({});     // { idProduit: "12000" }
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState("");
  const [recherche, setRecherche] = useState("");
  const [vue, setVue] = useState("manquants");  // manquants | tous

  useEffect(() => { charger(); }, []);

  async function charger() {
    const snap = await getDocs(collection(db, "produits"));
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    data.sort((a, b) => (a.nom || "").localeCompare(b.nom || ""));
    setProduits(data);

    // Pre-remplit les champs avec les prix d'achat deja connus
    const init = {};
    data.forEach(p => { if (aPrixAchat(p)) init[p.id] = String(p.prixAchat); });
    setSaisie(init);
    setLoading(false);
  }

  // ---------- Enregistrement ----------

  async function enregistrerUn(p) {
    const valeur = Number(saisie[p.id] || 0);
    if (valeur <= 0) { alert("Saisis un prix d'achat superieur a 0."); return; }
    setEnCours(true);
    try {
      await updateDoc(doc(db, "produits", p.id), { prixAchat: valeur });
      setProduits(prev => prev.map(x => x.id === p.id ? { ...x, prixAchat: valeur } : x));
      setMessage(`${p.nom} : prix d'achat enregistre.`);
      setTimeout(() => setMessage(""), 2500);
    } catch {
      alert("Erreur lors de l'enregistrement.");
    }
    setEnCours(false);
  }

  async function enregistrerTout() {
    // Tous les produits dont le champ a une valeur differente de ce qui est en base
    const aEcrire = produits.filter(p => {
      const v = Number(saisie[p.id] || 0);
      return v > 0 && v !== Number(p.prixAchat || 0);
    });

    if (aEcrire.length === 0) {
      alert("Rien de nouveau a enregistrer.");
      return;
    }
    if (!confirm(`Enregistrer le prix d'achat de ${aEcrire.length} produit(s) ?`)) return;

    setEnCours(true);
    let ok = 0;
    for (const p of aEcrire) {
      try {
        await updateDoc(doc(db, "produits", p.id), { prixAchat: Number(saisie[p.id]) });
        ok++;
      } catch { /* on continue */ }
    }
    setProduits(prev => prev.map(p => {
      const v = Number(saisie[p.id] || 0);
      return v > 0 ? { ...p, prixAchat: v } : p;
    }));
    setEnCours(false);
    setMessage(`${ok} produit(s) mis a jour.`);
    setTimeout(() => setMessage(""), 4000);
  }

  // ---------- Calculs ----------

  const manquants = produits.filter(p => !aPrixAchat(p));
  const remplis = produits.length - manquants.length;
  const pct = produits.length > 0 ? Math.round((remplis / produits.length) * 100) : 0;

  const enStock = produits.filter(p => !p.prochainArrivage);
  const valeurAchat = enStock.reduce((a, p) => a + Number(p.prixAchat || 0) * Number(p.stock || 0), 0);
  const valeurVente = enStock.reduce((a, p) => a + Number(p.prix || 0) * Number(p.stock || 0), 0);
  const margeStock = valeurVente - valeurAchat;

  const aVenir = produits.filter(p => p.prochainArrivage);
  const coutAVenir = aVenir.reduce((a, p) => a + Number(p.prixAchat || 0) * Number(p.stockArrivage || 0), 0);
  const venteAVenir = aVenir.reduce((a, p) => a + Number(p.prix || 0) * Number(p.stockArrivage || 0), 0);

  // Combien de modifications en attente
  const enAttente = produits.filter(p => {
    const v = Number(saisie[p.id] || 0);
    return v > 0 && v !== Number(p.prixAchat || 0);
  }).length;

  // ---------- Liste affichee ----------

  const base = vue === "manquants" ? manquants : produits;
  const liste = base.filter(p => {
    if (!recherche) return true;
    const texte = (p.nom || "").toLowerCase() + " " + (p.categorie || "").toLowerCase();
    return texte.includes(recherche.toLowerCase());
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileNav open={menuOpen} setOpen={setMenuOpen} />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 md:ml-56 p-4 md:p-8">

          <div className="mb-6">
            <h2 className="font-black text-xl md:text-2xl">Prix d'achat et marges</h2>
            <p className="text-gray-400 text-sm mt-1">
              Saisis ici ce que chaque produit t'a coute. C'est la seule facon d'avoir un vrai benefice.
            </p>
          </div>

          {/* EXPLICATION */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 mb-6">
            <p className="text-sm text-indigo-800 font-bold mb-1">Pourquoi c'est important</p>
            <p className="text-sm text-indigo-700">
              Si tu vends un crampon a 18 000 F, le site compte aujourd'hui 18 000 F de gain.
              Mais si tu l'as achete 12 000 F, ton vrai gain c'est 6 000 F.
              Une fois le prix d'achat saisi partout, le journal mensuel et la valeur du stock
              affichent ton benefice reel.
            </p>
          </div>

          {/* PROGRESSION */}
          {!loading && (
            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="font-bold text-sm">Progression de la saisie</p>
                <p className="font-black text-sm">{remplis} / {produits.length}</p>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                <div className={`h-3 rounded-full transition-all ${pct === 100 ? "bg-green-500" : "bg-indigo-500"}`}
                  style={{ width: `${pct}%` }} />
              </div>
              <p className={`text-xs mt-2 font-medium ${pct === 100 ? "text-green-600" : "text-orange-600"}`}>
                {pct === 100
                  ? "Tous les produits ont un prix d'achat. Tes chiffres sont fiables."
                  : `${manquants.length} produit(s) encore sans prix d'achat.`}
              </p>
            </div>
          )}

          {/* STATS */}
          {!loading && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <p className="text-gray-400 text-xs mb-1">Argent immobilise en stock</p>
                <p className="font-black text-lg text-indigo-700">{formatPrix(valeurAchat)}</p>
                <p className="text-gray-400 text-xs mt-1">Prix d'achat x quantites en stock</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <p className="text-gray-400 text-xs mb-1">Valeur de vente du stock</p>
                <p className="font-black text-lg text-gray-900">{formatPrix(valeurVente)}</p>
                <p className="text-gray-400 text-xs mt-1">Si tout se vend au prix affiche</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <p className="text-gray-400 text-xs mb-1">Benefice attendu sur ce stock</p>
                <p className={`font-black text-lg ${margeStock >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {formatPrix(margeStock)}
                </p>
                <p className="text-gray-400 text-xs mt-1">
                  {valeurVente > 0 ? Math.round((margeStock / valeurVente) * 100) : 0}% du chiffre d'affaires
                </p>
              </div>
            </div>
          )}

          {/* PRODUITS A VENIR */}
          {!loading && aVenir.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
              <p className="font-bold text-blue-800 text-sm mb-2">
                Produits a venir ({aVenir.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-blue-500 text-xs">Ce que l'arrivage va couter</p>
                  <p className="font-black text-blue-800">{formatPrix(coutAVenir)}</p>
                </div>
                <div>
                  <p className="text-blue-500 text-xs">Valeur de vente prevue</p>
                  <p className="font-black text-blue-800">{formatPrix(venteAVenir)}</p>
                </div>
                <div>
                  <p className="text-blue-500 text-xs">Benefice attendu</p>
                  <p className="font-black text-green-700">{formatPrix(venteAVenir - coutAVenir)}</p>
                </div>
              </div>
              <p className="text-xs text-blue-600 mt-2">
                Les produits a venir sont dans la liste ci-dessous avec le badge "A venir" :
                saisis leur prix d'achat maintenant pour savoir ce que la commande te coute.
              </p>
            </div>
          )}

          {/* BARRE D'ACTIONS */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3 sticky top-0 md:top-0 z-30">
            <input value={recherche} onChange={e => setRecherche(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-gray-400"
              placeholder="Rechercher un produit..." />
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex gap-2">
                <button onClick={() => setVue("manquants")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    vue === "manquants" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}>
                  A saisir ({manquants.length})
                </button>
                <button onClick={() => setVue("tous")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    vue === "tous" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}>
                  Tous ({produits.length})
                </button>
              </div>
              <button onClick={enregistrerTout} disabled={enCours || enAttente === 0}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-indigo-700 transition disabled:opacity-40 disabled:cursor-not-allowed">
                {enCours ? "Enregistrement..." : `Enregistrer tout (${enAttente})`}
              </button>
            </div>
            {message && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-3 py-2 font-medium">
                {message}
              </div>
            )}
          </div>

          {/* LISTE */}
          {loading ? <div className="text-gray-400">Chargement...</div> : (
            <div className="space-y-3">
              {liste.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 text-center py-16 text-gray-400">
                  {vue === "manquants"
                    ? "Aucun produit sans prix d'achat. Tout est saisi !"
                    : "Aucun produit ne correspond."}
                </div>
              ) : liste.map(p => {
                const pv = Number(p.prix || 0);
                const saisi = Number(saisie[p.id] || 0);
                const marge = pv - saisi;
                const taux = pv > 0 && saisi > 0 ? Math.round((marge / pv) * 100) : 0;
                const modifie = saisi > 0 && saisi !== Number(p.prixAchat || 0);
                const qte = p.prochainArrivage ? Number(p.stockArrivage || 0) : Number(p.stock || 0);

                return (
                  <div key={p.id}
                    className={`bg-white rounded-xl border p-4 ${modifie ? "border-indigo-400 ring-1 ring-indigo-200" : "border-gray-200"}`}>
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                        {p.image
                          ? <img src={p.image} alt={p.nom} className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">Photo</div>
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <p className="font-bold text-sm">{p.nom}</p>
                            <p className="text-gray-400 text-xs">
                              {p.categorie}
                              {!p.prochainArrivage && ` — ${qte} en stock`}
                            </p>
                            {p.prochainArrivage && (
                              <span className="inline-block mt-1 bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium">
                                A venir le {formatDateFr(p.dateArrivage)} — {qte} prevues
                              </span>
                            )}
                            {!aPrixAchat(p) && (
                              <span className="inline-block mt-1 ml-1 bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full font-bold">
                                Prix d'achat manquant
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-gray-400 text-xs">Prix de vente</p>
                            <p className="font-black text-sm">{formatPrix(pv)}</p>
                          </div>
                        </div>

                        {/* Saisie */}
                        <div className="mt-3 flex items-end gap-2 flex-wrap">
                          <div className="flex-1 min-w-[140px]">
                            <label className="text-xs text-gray-500 block mb-1">Prix d'achat (FCFA)</label>
                            <input type="number" min="0"
                              value={saisie[p.id] ?? ""}
                              onChange={e => setSaisie(s => ({ ...s, [p.id]: e.target.value }))}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-bold focus:outline-none focus:border-indigo-500"
                              placeholder="Combien l'as-tu paye ?" />
                          </div>
                          <button onClick={() => enregistrerUn(p)} disabled={enCours || !modifie}
                            className="bg-gray-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-gray-700 transition disabled:opacity-40 disabled:cursor-not-allowed">
                            Enregistrer
                          </button>
                        </div>

                        {/* Lecture de la marge */}
                        {saisi > 0 && pv > 0 && (
                          <div className={`mt-2 rounded-lg px-3 py-2 text-xs font-bold ${
                            marge > 0 ? "bg-green-50 text-green-700"
                            : marge === 0 ? "bg-orange-50 text-orange-700"
                            : "bg-red-50 text-red-700"
                          }`}>
                            {marge > 0 ? (
                              <>
                                Marge {formatPrix(marge)} par unite ({taux}%)
                                {qte > 0 && <span className="font-medium"> — soit {formatPrix(marge * qte)} sur {qte} unites</span>}
                              </>
                            ) : marge === 0 ? (
                              "Aucun gain : tu vends au prix d'achat."
                            ) : (
                              `ATTENTION : tu perds ${formatPrix(Math.abs(marge))} par unite.`
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex gap-3 flex-wrap">
            <Link to="/admin/products"
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">
              Retour aux produits
            </Link>
            <Link to="/admin/stock"
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition">
              Valeur du stock
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
