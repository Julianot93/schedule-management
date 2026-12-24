import { useEffect, useState } from "react";
import { Loader } from "./spin/Spinner";
import {
  FiSearch,
  FiActivity,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiX,
} from "react-icons/fi";
import api from "../hooks/api";
import { toast } from "sonner";

const PAGE_SIZE = 20;

const Audit = () => {
  const [loading, setLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchField, setSearchField] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchAuditLogs = (targetPage = page) => {
    setLoading(true);
    api
      .get("/audit", {
        params: {
          page: targetPage,
          pageSize,
          search: searchField.trim() || undefined,
        },
      })
      .then((rep) => {
        const data = rep.data || {};
        setAuditLogs(data.items || []);
        setTotalItems(data.totalItems || 0);
        setTotalPages(data.totalPages || 0);
        setPage(data.page || targetPage);
      })
      .catch((err) => {
        console.error("Erreur lors du chargement des logs d'audit:", err);
        setAuditLogs([]);
        setTotalItems(0);
        setTotalPages(0);
        toast.error("Erreur", { description: "Impossible de charger les logs d'audit." });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAuditLogs(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  const handleSearchChange = (e) => {
    setSearchField(e.target.value);
    if (page !== 1) {
      setPage(1);
    } else {
      fetchAuditLogs(1);
    }
  };

  const goToPage = (next) => {
    if (next < 1 || next > totalPages || next === page) return;
    setPage(next);
  };

  const actionBadge = (action) => {
    const lower = (action || "").toLowerCase();
    if (lower.includes("create") || lower.includes("ajout") || lower.includes("création"))
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    if (lower.includes("update") || lower.includes("modif"))
      return "bg-blue-100 text-blue-700 border-blue-200";
    if (lower.includes("delete") || lower.includes("suppr"))
      return "bg-rose-100 text-rose-700 border-rose-200";
    if (lower.includes("publish") || lower.includes("publi"))
      return "bg-violet-100 text-violet-700 border-violet-200";
    if (lower.includes("login") || lower.includes("connexion"))
      return "bg-indigo-100 text-indigo-700 border-indigo-200";
    if (lower.includes("logout") || lower.includes("déconnexion"))
      return "bg-slate-100 text-slate-700 border-slate-200";
    return "bg-amber-100 text-amber-700 border-amber-200";
  };

  const roleBadge = (role) => {
    const lower = (role || "").toLowerCase();
    if (lower === "admin") return "bg-blue-100 text-blue-700 border-blue-200";
    if (
      lower === "secretaire" ||
      lower === "secretary" ||
      lower === "responsable_planning"
    )
      return "bg-indigo-100 text-indigo-700 border-indigo-200";
    if (lower === "enseignant")
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  };

  const pageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const start = Math.max(1, Math.min(page - 3, totalPages - 6));
    return Array.from({ length: 7 }, (_, i) => start + i);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-100">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Journal d'audit
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Consultez l'historique des actions effectuées dans le système
            (réservé aux administrateurs).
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
              onChange={handleSearchChange}
              className="w-full border border-slate-200 bg-slate-50/50 ps-10 pe-4 py-2.5 text-sm text-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder-slate-400"
              placeholder="Rechercher par utilisateur, action ou entité..."
            />
          </div>
          <button
            type="button"
            onClick={() => fetchAuditLogs(page)}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            aria-label="Actualiser"
          >
            <FiRefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="max-h-[700px] overflow-y-auto">
            <table className="min-w-full text-left border-collapse">
              <thead className="bg-slate-50 text-slate-400 font-semibold text-xs uppercase tracking-wider sticky top-0 z-10 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">Utilisateur</th>
                  <th className="px-6 py-4">Rôle</th>
                  <th className="px-6 py-4">Action</th>
                  <th className="px-6 py-4">Entité</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4 text-center">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-20 text-center">
                      <Loader size="lg" color="blue" />
                    </td>
                  </tr>
                ) : auditLogs.length > 0 ? (
                  auditLogs.map((log, index) => (
                    <tr
                      key={log.id || index}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-11 w-11 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-semibold text-xs">
                            {(log.userName || "U").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">
                              {log.userName || "Inconnu"}
                            </div>
                            <div className="text-xs font-medium text-slate-500 mt-0.5">
                              {log.userId || "N/A"}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-4 font-semibold rounded-full border ${roleBadge(log.userRole)}`}
                        >
                          {log.userRole || "N/A"}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-4 font-semibold rounded-full border ${actionBadge(log.action)}`}
                        >
                          {log.action || "N/A"}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-slate-600 font-medium">
                        {log.entityType || "N/A"}
                        {log.entityId && (
                          <span className="text-slate-400 text-xs ml-1">
                            #{log.entityId}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-slate-500 font-medium text-xs">
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleString("fr-FR")
                          : "N/A"}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {(log.oldValues || log.newValues) && (
                            <button
                              title="Voir les détails"
                              className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors cursor-pointer"
                              onClick={() => setSelectedLog(log)}
                            >
                              <FiActivity className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="6"
                      className="text-center py-16 text-slate-400 italic"
                    >
                      Aucun journal d'audit trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/40">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              {totalItems} action{totalItems > 1 ? "s" : ""}
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1 || loading}
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Page précédente"
            >
              <FiChevronLeft size={16} />
            </button>

            {pageNumbers().map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => goToPage(num)}
                disabled={loading}
                className={`min-w-[34px] px-2 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  num === page
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages || loading}
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Page suivante"
            >
              <FiChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {selectedLog && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedLog(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Détails de l'action"
            className="w-full max-w-lg rounded-2xl border border-slate-200/80 bg-ift-white shadow-xl"
          >
            <div className="flex items-center justify-between gap-4 border-b-2 border-ift-primary p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ift-primary text-ift-white shadow-xs">
                  <FiActivity className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold tracking-tight text-slate-900">
                  Détails de l&apos;action
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Fermer"
                className="cursor-pointer rounded-full bg-slate-100 p-1.5 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] space-y-4 overflow-y-auto p-6 text-sm">
              <div>
                <p className="font-semibold text-slate-900">Ancienne valeur</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-slate-500">
                  {selectedLog.oldValues || "—"}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">Nouvelle valeur</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-slate-500">
                  {selectedLog.newValues || "—"}
                </p>
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-ift-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Audit;