import { useEffect, useState } from "react";
import {
  Bell,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  Eye,
  CheckCircle,
  Bookmark,
  BookmarkCheck,
  Clock,
  X,
} from "lucide-react";
import teacherApi from "../../hooks/teacherApi";
import { formatDate, formatDateTime, truncate } from "../../utils/dateUtils";

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    type: "all",
    page: 1,
    limit: 10,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    loadAnnouncements();
  }, [filters]);

  const loadAnnouncements = async () => {
    try {
      setIsLoading(true);
      setError("");
      const response = await teacherApi.announcements.getMyAnnouncements(filters);
      setAnnouncements(response.data || []);
      setTotalPages(response.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du chargement des annonces");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleSearch = (e) => {
    setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }));
  };

  const openDetail = (announcement) => {
    setSelectedAnnouncement(announcement);
    setShowDetail(true);
  };

  const unreadCount = announcements.filter((a) => !a.estLu).length;

  const types = [
    { value: "all", label: "Toutes" },
    { value: "info", label: "Information" },
    { value: "urgence", label: "Urgent" },
    { value: "evenement", label: "Événement" },
    { value: "rappel", label: "Rappel" },
  ];

  const getTypeColor = (type) => {
    switch (type) {
      case "urgence":
        return "bg-red-100 text-red-600";
      case "evenement":
        return "bg-purple-100 text-purple-600";
      case "rappel":
        return "bg-amber-100 text-amber-600";
      default:
        return "bg-blue-100 text-blue-600";
    }
  };

  const getTypeBadgeColor = (type) => {
    switch (type) {
      case "urgence":
        return "bg-red-100 text-red-700";
      case "evenement":
        return "bg-purple-100 text-purple-700";
      case "rappel":
        return "bg-amber-100 text-amber-700";
      default:
        return "bg-blue-100 text-blue-700";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Annonces</h1>
          <p className="text-slate-500 mt-1">
            Consultez les communications officielles de l'administration
          </p>
        </div>
        {unreadCount > 0 && (
          <span className="px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm font-medium">
            {unreadCount} nouvelle{unreadCount > 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher dans les annonces..."
              value={filters.search}
              onChange={handleSearch}
              className="input pl-10"
            />
          </div>
          <select
            value={filters.type}
            onChange={(e) => handleFilterChange("type", e.target.value)}
            className="input w-auto"
          >
            {types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-6 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-slate-200 rounded-lg" />
                  <div className="flex-1 space-y-3">
                    <div className="h-5 bg-slate-200 rounded w-1/3" />
                    <div className="h-4 bg-slate-200 rounded w-1/2" />
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center text-slate-500">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p>{error}</p>
          </div>
        ) : announcements.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">Aucune annonce</h3>
            <p className="text-slate-500">Les annonces de l'administration apparaîtront ici.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {announcements.map((announcement) => (
              <button
                key={announcement.idAnnonce}
                onClick={() => openDetail(announcement)}
                className={`w-full p-6 text-left hover:bg-slate-50 transition-colors flex flex-col md:flex-row md:items-start gap-4 ${
                  !announcement.estLu ? "bg-blue-50" : ""
                }`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${getTypeColor(announcement.type)}`}>
                  <Bell className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className={`font-semibold ${!announcement.estLu ? "text-slate-900" : "text-slate-700"}`}>
                        {announcement.titre}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                        <span className={`${getTypeBadgeColor(announcement.type)} px-2 py-0.5 rounded-full text-xs font-medium`}>
                          {announcement.type}
                        </span>
                        {announcement.estPrioritaire && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Prioritaire
                          </span>
                        )}
                        <span>{formatDate(announcement.datePublication)}</span>
                      </div>
                    </div>
                    {!announcement.estLu && (
                      <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-slate-600 mt-2 line-clamp-2">{truncate(announcement.contenu, 250)}</p>
                  <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                    <span>Publiée le {formatDateTime(announcement.datePublication)}</span>
                    {announcement.dateExpiration && (
                      <span className={`flex items-center gap-1 ${new Date(announcement.dateExpiration) < new Date() ? "text-red-500" : "text-slate-400"}`}>
                        <Clock className="w-3 h-3" />
                        Expire le {formatDate(announcement.dateExpiration)}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between">
            <p className="text-sm text-slate-500">Page {filters.page} sur {totalPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                disabled={filters.page === 1}
                className="btn-secondary"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                disabled={filters.page >= totalPages}
                className="btn-secondary"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showDetail && selectedAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">Détail de l'annonce</h2>
              <button
                onClick={() => setShowDetail(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${getTypeColor(selectedAnnouncement.type)}`}>
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{selectedAnnouncement.titre}</h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
                    <span className={`${getTypeBadgeColor(selectedAnnouncement.type)} px-2 py-0.5 rounded-full text-xs font-medium`}>
                      {selectedAnnouncement.type}
                    </span>
                    {selectedAnnouncement.estPrioritaire && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                        Prioritaire
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200">
                <p className="text-slate-700 whitespace-pre-wrap">{selectedAnnouncement.contenu}</p>
              </div>
              <div className="pt-4 border-t border-slate-200 text-sm text-slate-500">
                <p>Publiée le {formatDateTime(selectedAnnouncement.datePublication)}</p>
                {selectedAnnouncement.dateExpiration && (
                  <p>Expire le {formatDate(selectedAnnouncement.dateExpiration)}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}