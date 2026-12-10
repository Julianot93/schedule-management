import { useEffect, useState } from "react";
import {
  Send,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  ArrowRight,
  MoreVertical,
  X,
} from "lucide-react";
import teacherApi from "../../hooks/teacherApi";
import { formatDateTime, truncate } from "../../utils/dateUtils";

const MESSAGE_TYPES = [
  { value: "all", label: "Tous" },
  { value: "info", label: "Information" },
  { value: "cancellation", label: "Annulation" },
  { value: "question", label: "Question" },
  { value: "autre", label: "Autre" },
];

const MESSAGE_STATUSES = [
  { value: "all", label: "Tous" },
  { value: "unread", label: "Non lus" },
  { value: "read", label: "Lus" },
  { value: "replied", label: "Répondu" },
  { value: "processed", label: "Traité" },
];

export default function Messages() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    type: "all",
    status: "all",
    page: 1,
    limit: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [isReplying, setIsReplying] = useState(false);

  useEffect(() => {
    loadMessages();
  }, [filters]);

  const loadMessages = async () => {
    try {
      setIsLoading(true);
      setError("");
      const response = await teacherApi.messages.getMyMessages(filters);
      setMessages(response.data || []);
      setTotalPages(response.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du chargement des messages");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setFilters((prev) => ({ ...prev, search: value, page: 1 }));
  };

  const handleReply = (message) => {
    setSelectedMessage(message);
    setReplyContent("");
    setShowReplyModal(true);
  };

  const handleReplySubmit = async () => {
    if (!selectedMessage || !replyContent.trim()) return;
    setIsReplying(true);
    try {
      await teacherApi.messages.reply(selectedMessage.idMessage, replyContent);
      setShowReplyModal(false);
      setSelectedMessage(null);
      await loadMessages();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi de la réponse");
    } finally {
      setIsReplying(false);
    }
  };

  const unreadCount = messages.filter((m) => m.statusMes === "unread").length;

  const getMessageTypeColor = (type) => {
    switch (type) {
      case "info":
        return "bg-blue-100 text-blue-600";
      case "cancellation":
        return "bg-amber-100 text-amber-600";
      case "question":
        return "bg-purple-100 text-purple-600";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case "unread":
        return "bg-blue-100 text-blue-700";
      case "read":
        return "bg-emerald-100 text-emerald-700";
      case "replied":
        return "bg-purple-100 text-purple-700";
      case "processed":
        return "bg-slate-100 text-slate-700";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "unread":
        return "Non lu";
      case "read":
        return "Lu";
      case "replied":
        return "Répondu";
      case "processed":
        return "Traité";
      default:
        return status;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Messagerie</h1>
          <p className="text-slate-500 mt-1">
            Gérez vos communications avec l'administration
          </p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <span className="px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm font-medium">
              {unreadCount} non lu{unreadCount > 1 ? "s" : ""}
            </span>
          )}
          <button className="btn-primary">
            <MessageSquare className="w-4 h-4 mr-1" />
            Nouveau message
          </button>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher..."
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
            {MESSAGE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="input w-auto"
          >
            {MESSAGE_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-4 animate-pulse">
                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-slate-200 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-1/3" />
                    <div className="h-3 bg-slate-200 rounded w-2/3" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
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
        ) : messages.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">Aucun message</h3>
            <p className="text-slate-500">Vos messages apparaîtront ici.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {messages.map((message) => (
              <div
                key={message.idMessage}
                className={`p-4 hover:bg-slate-50 transition-colors flex flex-col md:flex-row md:items-start gap-4 ${
                  message.statusMes === "unread" ? "bg-blue-50" : ""
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${getMessageTypeColor(message.type)}`}>
                  <MessageSquare className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className={`font-medium ${message.statusMes === "unread" ? "text-slate-900" : "text-slate-700"}`}>
                        {message.sujet}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                        <span className={`${getStatusBadgeColor(message.statusMes)} px-2 py-0.5 rounded-full text-xs font-medium`}>
                          {getStatusLabel(message.statusMes)}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                          {message.type}
                        </span>
                        <span>{formatDateTime(message.dateCreation)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {message.type === "cancellation" && message.statusMes !== "processed" && (
                        <button onClick={() => handleReply(message)} className="btn-secondary text-sm">
                          Répondre
                        </button>
                      )}
                      {message.statusMes === "unread" && (
                        <span className="w-2 h-2 rounded-full bg-primary-500" />
                      )}
                    </div>
                  </div>
                  <p className="text-slate-600 mt-2 line-clamp-2">{truncate(message.contenu, 200)}</p>
                  {message.contenuReponse && (
                    <div className="mt-3 p-3 rounded-lg bg-slate-100 border-l-4 border-primary-500">
                      <p className="text-xs font-medium text-slate-500 mb-1">Réponse de l'administration</p>
                      <p className="text-sm text-slate-700">{message.contenuReponse}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Répondu le {formatDateTime(message.dateReponse)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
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

      {showReplyModal && selectedMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">Répondre au message</h2>
              <button
                onClick={() => setShowReplyModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="font-medium text-slate-900">{selectedMessage.sujet}</p>
                <p className="text-sm text-slate-600 mt-1">{truncate(selectedMessage.contenu, 300)}</p>
              </div>
              <div>
                <label htmlFor="replyContent" className="label">Votre réponse</label>
                <textarea
                  id="replyContent"
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  rows={6}
                  className="input"
                  placeholder="Tapez votre réponse ici..."
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowReplyModal(false)}
                  className="btn-secondary flex-1"
                  disabled={isReplying}
                >
                  Annuler
                </button>
                <button
                  onClick={handleReplySubmit}
                  className="btn-primary flex-1"
                  disabled={isReplying || !replyContent.trim()}
                >
                  {isReplying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      Envoi...
                    </>
                  ) : (
                    "Envoyer"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}