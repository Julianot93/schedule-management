import { useEffect, useMemo, useState } from "react";
import {
  FiPlus,
  FiTrash2,
  FiEye,
  FiEyeOff,
  FiSearch,
  FiRotateCcw,
  FiX,
  FiKey,
  FiCheck,
  FiAlertCircle,
} from "react-icons/fi";
import { BsPinAngle, BsPinAngleFill } from "react-icons/bs";
import api from "../../hooks/api";
import CodeAccesEditorModal from "./CodeAccesEditorModal";
import CodeAccesRenewModal from "./CodeAccesRenewModal";
import CodeAccesDetailModal from "./CodeAccesDetailModal";

export default function CodeAccesManagement() {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modales
  const [editorOpen, setEditorOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewCode, setRenewCode] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailCode, setDetailCode] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState(null);

  // Filtres & recherche
  const [activeTab, setActiveTab] = useState("Tous");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchCodes();
  }, []);

  const fetchCodes = async () => {
    try {
      setError(null);
      const rep = await api.get("/admin/access-codes");
      setCodes(Array.isArray(rep.data) ? rep.data : []);
    } catch (err) {
      setError("Impossible de charger les codes d'accès.");
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditorError(null);
    setEditorOpen(true);
  };

  const openRenewModal = (code) => {
    setRenewCode(code);
    setRenewOpen(true);
  };

  const openDetailModal = (code) => {
    setDetailCode(code);
    setDetailOpen(true);
  };

  const handleEditorSubmit = async (payload) => {
    setSaving(true);
    setEditorError(null);

    try {
      const rep = await api.post("/admin/access-codes", {
        mentionId: parseInt(payload.mentionId, 10),
        niveauId: parseInt(payload.niveauId, 10),
        dateExpiration: payload.dateExpiration || null,
      });

      setEditorOpen(false);
      await fetchCodes();
    } catch (err) {
      setEditorError(
        err.response?.data?.message ||
          "Échec de la génération du code d'accès.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRenew = async (id, dateExpiration) => {
    setSaving(true);
    try {
      const rep = await api.post(`/admin/access-codes/${id}/renouveler`, {
        dateExpiration: dateExpiration || null,
      });
      setRenewOpen(false);
      setRenewCode(null);
      await fetchCodes();
      return rep.data?.codeAffichage || rep.data?.code || null;
    } catch (err) {
      setEditorError(
        err.response?.data?.message || "Échec du renouvellement du code.",
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleActivate = async (code) => {
    try {
      setError(null);
      if (code.estActive) {
        await api.delete(`/admin/access-codes/${code.id}`);
      } else {
        await api.post(`/admin/access-codes/${code.id}/reactiver`);
      }
      await fetchCodes();
    } catch (err) {
      setError("Échec de la mise à jour du statut.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer définitivement ce code d'accès ?")) return;
    try {
      setError(null);
      await api.delete(`/admin/access-codes/${id}`);
      await fetchCodes();
    } catch (err) {
      setError("Échec de la suppression.");
    }
  };

  const stats = useMemo(() => {
    const actifs = codes.filter((c) => c.estActive).length;
    const inactifs = codes.filter((c) => !c.estActive).length;
    const expirant = codes.filter((c) => {
      if (!c.dateExpiration) return false;
      const exp = new Date(c.dateExpiration);
      const now = new Date();
      const diff = exp - now;
      return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000; // < 7 jours
    }).length;
    return { actifs, inactifs, expirant, total: codes.length };
  }, [codes]);

  const filteredCodes = useMemo(() => {
    return codes.filter((c) => {
      if (activeTab === "Actifs" && !c.estActive) return false;
      if (activeTab === "Inactifs" && c.estActive) return false;
      if (
        activeTab === "Expirant" &&
        (!c.dateExpiration ||
          new Date(c.dateExpiration) >
            new Date(Date.now() + 7 * 24 * 60 * 60 * 1000))
      )
        return false;

      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const hay = [c.mentionNom, c.niveauIntitule, c.id]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [codes, activeTab, searchQuery]);

  const formatDateFr = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const renderStatusBadge = (estActive, dateExpiration) => {
    if (!estActive) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <span className="w-2 h-2 rounded-full bg-slate-400" />
          Inactif
        </span>
      );
    }
    if (dateExpiration) {
      const exp = new Date(dateExpiration);
      const now = new Date();
      if (exp < now) {
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            Expiré
          </span>
        );
      }
      const diff = exp - now;
      if (diff < 7 * 24 * 60 * 60 * 1000) {
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Expire bientôt
          </span>
        );
      }
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
        <span className="w-2 h-2 rounded-full bg-emerald-600" />
        Actif
      </span>
    );
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6 text-center text-slate-500">
        Chargement des codes d'accès…
      </div>
    );
  }

  return (
    // <div className="max-w-6xl mx-auto p-6 space-y-6 bg-[#f5f7fc] min-h-screen">
    <div className="teacher-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
      {/* En-tête principal */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#19256c]">
            Gestion des codes d'accès
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Gérez les codes d'accès par promotion (mention + niveau). Un code
            actif par promotion. Le code est affiché une seule fois à la
            création ou au renouvellement.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#19256c] text-white text-sm font-semibold hover:bg-[#131d56] transition-colors shrink-0 shadow-xs"
        >
          <FiPlus className="w-4 h-4" />
          Générer un code
        </button>
      </div>

      {/* Erreur globale */}
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-600 hover:text-red-800"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Bandeau des 4 statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#e2e8f0] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f0] shadow-xs">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Codes actifs</p>
          <p className="text-2xl font-bold text-[#19256c] mt-2">
            {stats.actifs}
          </p>
          <p className="text-xs font-medium text-emerald-700 mt-2">
            Utilisables par les étudiants
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Codes inactifs</p>
          <p className="text-2xl font-bold text-[#19256c] mt-2">
            {stats.inactifs}
          </p>
          <p className="text-xs text-slate-400 mt-2">Désactivés ou expirés</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Expirant (&lt; 7 j)
          </p>
          <p className="text-2xl font-bold text-[#19256c] mt-2">
            {stats.expirant}
          </p>
          <p className="text-xs text-amber-600 mt-2">Attention requise</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total codes</p>
          <p className="text-2xl font-bold text-[#19256c] mt-2">
            {stats.total}
          </p>
          <p className="text-xs text-slate-400 mt-2">Créés depuis le début</p>
        </div>
      </div>

      {/* Barre de filtres */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="inline-flex items-center bg-white p-1 rounded-lg border border-[#e2e8f0] w-fit">
          {["Tous", "Actifs", "Inactifs", "Expirant"].map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#19256c] text-white"
                    : "text-slate-600 hover:text-[#19256c]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher (mention, niveau, ID)..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-slate-400 w-full sm:w-60 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20"
            />
          </div>
        </div>
      </div>

      {/* Liste des cartes de codes */}
      <div className="space-y-3">
        {filteredCodes.length === 0 ? (
          <div className="bg-white border border-[#e2e8f0] rounded-xl py-14 px-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center text-slate-400">
              <FiKey className="w-7 h-7 stroke-[1.75]" />
            </div>

            <h3 className="text-sm font-semibold text-slate-800">
              Aucun code d&apos;accès enregistré
            </h3>

            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
              Générez un code unique pour une mention et un niveau afin de
              permettre aux étudiants concernés de s&apos;authentifier dans leur
              espace dédié.
            </p>

            <button
              type="button"
              onClick={openCreateModal} // remplacez par votre fonction d'ouverture du modal/formulaire
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2.5 text-xs font-medium text-white shadow-xs hover:bg-[#1d4ed8] transition-colors cursor-pointer"
            >
              <FiKey className="w-4 h-4" />
              Générer un premier code
            </button>
          </div>
        ) : filteredCodes.length === 0 ? (
          <div className="bg-white border border-[#e2e8f0] rounded-xl p-10 text-center text-sm text-slate-400">
            Aucun code d&apos;accès ne correspond à vos filtres.
          </div>
        ) : (
          filteredCodes.map((c) => {
            const isActive = c.estActive;
            const mentionText = c.mentionNom || `Mention #${c.mentionId}`;
            const niveauText = c.niveauIntitule || `Niveau #${c.niveauId}`;
            const expiration = c.dateExpiration;
            const creation = c.dateCreation;
            const renouvellement = c.dateRenouvellement;

            return (
              <div
                key={c.id}
                className="bg-white border border-[#e2e8f0] rounded-xl p-5 hover:border-[#19256c]/40 transition-colors shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    {renderStatusBadge(c.estActive, c.dateExpiration)}
                    <span className="text-slate-300">·</span>
                    <span className="font-semibold text-[#19256c]">
                      {mentionText}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500">{niveauText}</span>
                  </div>

                  <h3 className="font-bold text-[#19256c] leading-snug font-mono text-lg">
                    {c.id.slice(0, 8)}…{c.id.slice(-4)}
                  </h3>

                  <p className="text-sm text-slate-600 line-clamp-1">
                    Créé le {formatDateFr(creation)}
                    {renouvellement &&
                      ` · Renouvelé le ${formatDateFr(renouvellement)}`}
                    {expiration && ` · Expire le ${formatDateFr(expiration)}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
                  {isActive ? (
                    <button
                      type="button"
                      onClick={() => toggleActivate(c)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-xs font-semibold hover:bg-[#f5f7fc] transition-colors"
                    >
                      <FiEyeOff className="w-3.5 h-3.5" />
                      Désactiver
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleActivate(c)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#19256c] text-white text-xs font-semibold hover:bg-[#131d56] transition-colors"
                    >
                      <FiCheck className="w-3.5 h-3.5" />
                      Réactiver
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openRenewModal(c)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-xs font-semibold hover:bg-[#f5f7fc] transition-colors"
                  >
                    <FiRotateCcw className="w-3.5 h-3.5" />
                    Renouveler
                  </button>

                  <button
                    type="button"
                    onClick={() => openDetailModal(c)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-xs font-semibold hover:bg-[#f5f7fc] transition-colors"
                  >
                    <FiEye className="w-3.5 h-3.5" />
                    Détails
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    title="Supprimer"
                    className="p-2 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modale création */}
      <CodeAccesEditorModal
        open={editorOpen}
        saving={saving}
        error={editorError}
        onClose={() => {
          setEditorOpen(false);
          setEditorError(null);
        }}
        onSubmit={handleEditorSubmit}
      />

      {/* Modale renouvellement */}
      <CodeAccesRenewModal
        open={renewOpen}
        code={renewCode}
        saving={saving}
        onClose={() => {
          setRenewOpen(false);
          setRenewCode(null);
        }}
        onSubmit={handleRenew}
      />

      {/* Modale détail */}
      <CodeAccesDetailModal
        open={detailOpen}
        code={detailCode}
        onClose={() => {
          setDetailOpen(false);
          setDetailCode(null);
        }}
      />
    </div>
  );
}
