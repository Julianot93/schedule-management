import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader } from "./spin/Spinner";
import { FiSearch, FiTrash2, FiRotateCcw, FiAlertCircle } from "react-icons/fi";
import {
  MdPerson,
  MdMenuBook,
  MdMeetingRoom,
  MdCalendarToday,
  MdEventNote,
  MdSchool,
  MdSchedule,
} from "react-icons/md";
import api from "../hooks/api";
import { toast } from "sonner";
import { useConfirm } from "./common/ConfirmDialog";

const modules = [
  { key: "users", label: "Utilisateurs", icon: <MdPerson /> },
  { key: "matieres", label: "Matières", icon: <MdMenuBook /> },
  { key: "salles", label: "Salles", icon: <MdMeetingRoom /> },
  { key: "annees", label: "Années scolaires", icon: <MdSchool /> },
  { key: "mentions", label: "Mentions", icon: <MdEventNote /> },
  { key: "niveaux", label: "Niveaux", icon: <MdSchedule /> },
  { key: "dispos", label: "Disponibilités", icon: <MdCalendarToday /> },
  { key: "edts", label: "Emplois du temps", icon: <MdEventNote /> },
];

const Corbeille = () => {
  const [searchParams] = useSearchParams();
  const [activeModule, setActiveModule] = useState(() => searchParams.get("module") || "users");
  const [loading, setLoading] = useState(false);
  const [deletedItems, setDeletedItems] = useState([]);
  const [searchField, setSearchField] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [deleting, setDeleting] = useState({});
  const confirm = useConfirm();

  const fetchDeleted = async () => {
    setLoading(true);
    try {
      let url = "";
      switch (activeModule) {
        case "users":
          url = "user/deleted/responsables";
          break;
        case "matieres":
          url = "matiere/deleted";
          break;
        case "salles":
          url = "salle/deleted";
          break;
        case "annees":
          url = "annee/deleted";
          break;
        case "mentions":
          url = "mention/deleted";
          break;
        case "niveaux":
          url = "niveau/deleted";
          break;
        case "dispos":
          url = "disponibilite/deleted";
          break;
        case "edts":
          url = "edt/deleted";
          break;
      }
      const rep = await api.get(url);
      setDeletedItems(rep.data || []);
    } catch (err) {
      console.error("Erreur chargement corbeille:", err);
      setDeletedItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeleted();
  }, [activeModule]);

  const restoreItem = async (id) => {
    setDeleting({ ...deleting, [id]: true });
    try {
      let url = "";
      switch (activeModule) {
        case "users":
          url = `user/restore/responsable/${id}`;
          break;
        case "matieres":
          url = `matiere/restore/${id}`;
          break;
        case "salles":
          url = `salle/restore/${id}`;
          break;
        case "annees":
          url = `annee/restore/${id}`;
          break;
        case "mentions":
          url = `mention/restore/${id}`;
          break;
        case "niveaux":
          url = `niveau/restore/${id}`;
          break;
        case "dispos":
          url = `disponibilite/restore/${id}`;
          break;
        case "edts":
          url = `edt/restore/${id}`;
          break;
      }
      await api.put(url);
      toast.success("Restauré", { description: "L'élément a été restauré avec succès." });
      fetchDeleted();
    } catch (err) {
      toast.error("Erreur", { description: "Impossible de restaurer l'élément." });
    } finally {
      setDeleting({ ...deleting, [id]: false });
    }
  };

  const permanentDelete = async (id) => {
    const confirmed = await confirm({
      title: "Suppression définitive",
      message: "Cette action est irréversible. Continuer ?",
      confirmText: "Oui, supprimer",
      cancelText: "Annuler",
      variant: "danger",
    });
    if (!confirmed) return;

    setDeleting({ ...deleting, [id]: true });
    try {
      let url = "";
      switch (activeModule) {
        case "users":
          url = `user/permanent/responsable/${id}`;
          break;
        case "matieres":
          url = `matiere/permanent/${id}`;
          break;
        case "salles":
          url = `salle/permanent/${id}`;
          break;
        case "annees":
          url = `annee/permanent/${id}`;
          break;
        case "mentions":
          url = `mention/permanent/${id}`;
          break;
        case "niveaux":
          url = `niveau/permanent/${id}`;
          break;
        case "dispos":
          url = `disponibilite/permanent/${id}`;
          break;
        case "edts":
          url = `edt/permanent/${id}`;
          break;
      }
      await api.delete(url);
      toast.success("Supprimé", { description: "L'élément a été supprimé définitivement." });
      fetchDeleted();
    } catch (err) {
      toast.error("Erreur", { description: "Impossible de supprimer définitivement." });
    } finally {
      setDeleting({ ...deleting, [id]: false });
    }
  };

  const filteredItems = deletedItems.filter((item) => {
    const term = searchField.toLowerCase();
    const name = [
      item.nom || item.nomMat || item.nomSalle || item.intitule ||
      item.typeCal || item.nomMent || item.type || "",
    ].join(" ").toLowerCase();

    const matchTerm = name.includes(term);

    if (activeModule === "edts") {
      const matchDate = !dateFilter || item.jour === dateFilter;
      return matchTerm && matchDate;
    }

    return matchTerm;
  });

  const getItemName = (item) => {
    if (activeModule === "edts") {
      return item.nomMatiere || item.type || "Inconnu";
    }
    return (
      item.nom ||
      item.nomMat ||
      item.nomSalle ||
      item.intitule ||
      item.typeCal ||
      item.nomMent ||
      item.type ||
      "Inconnu"
    );
  };

  const getItemIcon = () => {
    switch (activeModule) {
      case "users": return <MdPerson />;
      case "matieres": return <MdMenuBook />;
      case "salles": return <MdMeetingRoom />;
      case "annees": return <MdSchool />;
      case "mentions": return <MdEventNote />;
      case "niveaux": return <MdSchedule />;
      case "dispos": return <MdCalendarToday />;
      case "edts": return <MdEventNote />;
      default: return <MdPerson />;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-100">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Corbeille
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Éléments supprimés (soft delete). Restaurez ou supprimez définitivement.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-72">
            <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none text-slate-400">
              <FiSearch className="w-4 h-4" />
            </div>
            <input
              type="search"
              value={searchField}
              onChange={(e) => setSearchField(e.target.value)}
              className="w-full border border-slate-200 bg-slate-50/50 ps-10 pe-4 py-2.5 text-sm text-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder-slate-400"
              placeholder="Rechercher..."
            />
          </div>
          {activeModule === "edts" && (
            <div className="relative w-full sm:w-64">
              <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none text-slate-400">
                <MdCalendarToday className="w-4 h-4" />
              </div>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full border border-slate-200 bg-slate-50/50 ps-10 pe-4 py-2.5 text-sm text-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                placeholder="Filtrer par date"
              />
            </div>
          )}
        </div>
      </div>

      {/* Module tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {modules.map((m) => (
          <button
            key={m.key}
            onClick={() => setActiveModule(m.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              activeModule === m.key
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-500 bg-slate-50 hover:bg-slate-100 hover:text-slate-700 border border-slate-200"
            }`}
          >
            {m.icon} {m.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="max-h-[700px] overflow-y-auto">
            <table className="min-w-full text-left border-collapse">
              <thead className="bg-slate-50 text-slate-400 font-semibold text-xs uppercase tracking-wider sticky top-0 z-10 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">Élément</th>
                  <th className="px-6 py-4">Supprimé le</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="py-20 text-center">
                      <Loader size="lg" color="blue" />
                    </td>
                  </tr>
                ) : filteredItems.length > 0 ? (
                  filteredItems.map((item) => {
                    const id = item.id || item.idUt || item.idSalle || item.idAnnee || item.idMent || item.idNiv || item.codeMat || item.numDispo || item.numEd || item.idCal || item.idActivite;
                    const deletedAt = item.DeletedAt
                      ? new Date(item.DeletedAt).toLocaleString("fr-FR")
                      : "N/A";
                    return (
                      <tr
                        key={id}
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3.5">
                            <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-semibold">
                              {getItemIcon()}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{getItemName(item)}</div>
                              {activeModule === "edts" && (
                                <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                                  <div>
                                    <span className="font-semibold">Jour :</span>{" "}
                                    {item.jour ? new Date(item.jour).toLocaleDateString("fr-FR") : "N/A"}
                                  </div>
                                  <div>
                                    <span className="font-semibold">Semaine :</span>{" "}
                                    {item.semaine || "N/A"}
                                  </div>
                                  <div>
                                    <span className="font-semibold">Mention :</span>{" "}
                                    {item.mention || "N/A"} ·{" "}
                                    <span className="font-semibold">Niveau :</span>{" "}
                                    {item.niveau || "N/A"}
                                  </div>
                                  <div>
                                    <span className="font-semibold">Salle :</span>{" "}
                                    {item.nomSalle || "N/A"} ·{" "}
                                    <span className="font-semibold">Prof :</span>{" "}
                                    {item.prenomEns} {item.nomEns}
                                  </div>
                                  <div className="font-medium text-slate-700">
                                    {item.disponibilite || item.dispo || "—"}
                                  </div>
                                </div>
                              )}
                              <div className="text-xs font-medium text-slate-500 mt-0.5">
                                ID: {id || "N/A"}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-slate-500 font-medium text-xs">
                          {deletedAt}
                        </td>

                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => restoreItem(id)}
                              disabled={deleting[id]}
                              title="Restaurer"
                              className={`p-2 rounded-xl transition-all ${
                                deleting[id]
                                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                  : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 cursor-pointer"
                              }`}
                            >
                              <FiRotateCcw className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => permanentDelete(id)}
                              disabled={deleting[id]}
                              title="Suppression définitive"
                              className={`p-2 rounded-xl transition-all ${
                                deleting[id]
                                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                  : "bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                              }`}
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="3" className="text-center py-16 text-slate-400 italic">
                      <FiAlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      Aucun élément supprimé pour ce module.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Corbeille;
