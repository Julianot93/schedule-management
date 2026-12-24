import { useEffect, useState } from "react";
import {
  Bell,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Clock,
  X,
} from "lucide-react";
import teacherApi from "../../hooks/teacherApi";
import { formatDate, formatDateTime, truncate } from "../../utils/dateUtils";

function stripHtml(html) {
  if (!html) return "";
  if (typeof document === "undefined") return html.replace(/<[^>]*>/g, " ");
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.textContent || "";
}

function announcementText(announcement) {
  return announcement.resume || stripHtml(announcement.contenu || "");
}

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

  const openDetail = async (announcement) => {
    const readAnnouncement = { ...announcement, estLu: true };
    setSelectedAnnouncement(readAnnouncement);
    setShowDetail(true);
    setAnnouncements((prev) =>
      prev.map((a) =>
        a.idAnnonce === announcement.idAnnonce ? { ...a, estLu: true } : a,
      ),
    );
    try {
      await teacherApi.announcements.markAsRead(announcement.idAnnonce);
    } catch {
      // La lecture reste marquée localement ; le compteur serveur se resynchronisera au prochain chargement.
    }
  };

  const unreadCount = announcements.filter((a) => !a.estLu).length;

  const types = [
    { value: "all", label: "Toutes" },
    { value: "Scolarité", label: "Scolarité" },
    { value: "Examens", label: "Examens" },
    { value: "Événements", label: "Événements" },
    { value: "Bourses", label: "Bourses" },
    { value: "Administration", label: "Administration" },
  ];

  const getTypeColor = (type) => {
    switch (type) {
      case "urgence":
        return "bg-red-100 text-red-600";
      case "evenement":
        return "bg-ift-background text-ift-primary";
      case "rappel":
        return "bg-amber-100 text-amber-600";
      default:
        return "bg-ift-background text-ift-primary";
    }
  };

  const getTypeBadgeColor = (type) => {
    switch (type) {
      case "urgence":
        return "bg-red-100 text-red-700";
      case "evenement":
        return "bg-ift-background text-ift-primary";
      case "rappel":
        return "bg-amber-50 text-amber-700 border border-amber-200/80";
      default:
        return "bg-ift-background text-ift-primary";
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-ift-white p-6 rounded-2xl shadow-xs border-b-2 border-ift-primary">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-ift-primary text-ift-white flex items-center justify-center shrink-0 shadow-xs">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ift-text">Annonces</h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ift-background text-ift-primary border border-ift-border">
                  {unreadCount} nouvelle{unreadCount > 1 ? "s" : ""}
                </span>
              )}
            </div>
            <p className="text-sm text-ift-muted mt-1">
              Consultez les communications officielles de l'administration
            </p>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ift-muted" />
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
          <div className="divide-y divide-ift-border">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-6 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-ift-border rounded-xl" />
                  <div className="flex-1 space-y-3">
                    <div className="h-5 bg-ift-border rounded w-1/3" />
                    <div className="h-4 bg-ift-border rounded w-1/2" />
                    <div className="h-4 bg-ift-border rounded w-3/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center text-ift-muted">
            <AlertCircle className="w-12 h-12 text-ift-muted mx-auto mb-3" />
            <p>{error}</p>
          </div>
        ) : announcements.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-16 h-16 text-ift-muted mx-auto mb-4" />
            <h3 className="text-lg font-medium text-ift-text mb-2">Aucune annonce</h3>
            <p className="text-ift-muted">Les annonces de l'administration apparaîtront ici.</p>
          </div>
        ) : (
          <div className="divide-y divide-ift-border">
            {announcements.map((announcement) => (
              <button
                key={announcement.idAnnonce}
                onClick={() => openDetail(announcement)}
                className={`w-full p-6 text-left hover:bg-ift-background transition-colors flex flex-col md:flex-row md:items-start gap-4 ${
                  !announcement.estLu ? "bg-ift-background" : ""
                }`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${getTypeColor(announcement.type)}`}>
                  <Bell className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className={`font-semibold ${!announcement.estLu ? "text-ift-text" : "text-ift-text"}`}>
                        {announcement.titre}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-ift-muted">
                        <span className={`${getTypeBadgeColor(announcement.type)} px-2 py-0.5 rounded-full text-xs font-medium`}>
                          {announcement.type}
                        </span>
                        {announcement.estPrioritaire && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Prioritaire
                          </span>
                        )}
                        <span>{formatDate(announcement.datePublication)}</span>
                      </div>
                    </div>
                    {!announcement.estLu && (
                      <span className="w-2 h-2 rounded-full bg-ift-primary flex-shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-ift-muted mt-2 line-clamp-2">{truncate(announcementText(announcement), 250)}</p>
                  <div className="flex items-center gap-4 mt-3 text-xs text-ift-muted">
                    <span>Publiée le {formatDateTime(announcement.datePublication)}</span>
                    {announcement.dateExpiration && (
                      <span className={`flex items-center gap-1 ${new Date(announcement.dateExpiration) < new Date() ? "text-red-500" : "text-ift-muted"}`}>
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
          <div className="p-4 border-t border-ift-border flex items-center justify-between">
            <p className="text-sm text-ift-muted">Page {filters.page} sur {totalPages}</p>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto font-sans">
          <div className="bg-ift-white border border-ift-border rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-ift-border flex items-center justify-between">
              <h2 className="text-xl font-bold text-ift-text">Détail de l'annonce</h2>
              <button
                onClick={() => setShowDetail(false)}
                className="w-8 h-8 rounded-full bg-ift-background flex items-center justify-center text-ift-muted hover:bg-ift-border transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${getTypeColor(selectedAnnouncement.type)}`}>
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-ift-text">{selectedAnnouncement.titre}</h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-ift-muted">
                    <span className={`${getTypeBadgeColor(selectedAnnouncement.type)} px-2 py-0.5 rounded-full text-xs font-medium`}>
                      {selectedAnnouncement.type}
                    </span>
                    {selectedAnnouncement.estPrioritaire && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80">
                        Prioritaire
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-ift-border">
                {selectedAnnouncement.resume && (
                  <p className="text-ift-text font-medium mb-3">
                    {selectedAnnouncement.resume}
                  </p>
                )}
                {/<[a-z][\s\S]*>/i.test(selectedAnnouncement.contenu || "") ? (
                  <div
                    className="text-ift-text leading-relaxed [&_p]:mb-2.5 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_li]:my-1"
                    dangerouslySetInnerHTML={{
                      __html: selectedAnnouncement.contenu,
                    }}
                  />
                ) : (
                  <p className="text-ift-text whitespace-pre-wrap">
                    {selectedAnnouncement.contenu}
                  </p>
                )}
              </div>
              <div className="pt-4 border-t border-ift-border text-sm text-ift-muted">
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