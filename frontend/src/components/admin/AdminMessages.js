import React, { useEffect, useState } from "react";
import { FiCheckCircle, FiXCircle, FiRefreshCw } from "react-icons/fi";
import api from "../../hooks/api";
import Swal from "sweetalert2";
import { Loader } from "../spin/Spinner";
import { Calendar, Mail } from "lucide-react";

const swalTheme = {
  backdrop: "rgba(25, 37, 108, 0.35)",
  confirmButtonColor: "#19256c",
};

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatTime = (timeStr) => {
  if (!timeStr) return "";
  return String(timeStr).slice(0, 5).replace(":", "h");
};

export default function AdminMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all"); // all, unread, processed, cancellation
  const [selectedMessage, setSelectedMessage] = useState(null);

  const loadMessages = async () => {
    setLoading(true);
    try {
      // Get current user ID from token/cookies
      const res = await api.get("/messages/responsable/me");
      setMessages(res.data);
    } catch (err) {
      console.error("Erreur chargement messages:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const filteredMessages = messages.filter((msg) => {
    if (filter === "all") return true;
    if (filter === "unread") return msg.statusMes === "unread";
    if (filter === "processed") return msg.statusMes === "processed";
    if (filter === "cancellation") return msg.type === "cancellation";
    return true;
  });

  const handleMarkAsRead = async (messageId) => {
    try {
      await api.put(`/messages/${messageId}/read`);
      setMessages((prev) =>
        prev.map((m) =>
          m.idMes === messageId ? { ...m, statusMes: "read" } : m,
        ),
      );
    } catch (err) {
      console.error("Erreur:", err);
    }
  };

  const handleMarkAsProcessed = async (messageId) => {
    try {
      await api.put(`/messages/${messageId}/processed`);
      setMessages((prev) =>
        prev.map((m) =>
          m.idMes === messageId ? { ...m, statusMes: "processed" } : m,
        ),
      );
      Swal.fire({
        ...swalTheme,
        icon: "success",
        title: "Traitée",
        text: "Le message a été marqué comme traité.",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Impossible de marquer comme traité.",
      });
    }
  };

  const handleViewMessage = (message) => {
    setSelectedMessage(message);
    if (message.statusMes === "unread") {
      handleMarkAsRead(message.idMes);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "unread":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
            Non lu
          </span>
        );
      case "read":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200">
            Lu
          </span>
        );
      case "processed":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            Traitée
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const getTypeBadge = (type) => {
    if (type === "cancellation") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
          Annulation
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200">
        Général
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-100">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Messagerie Administration
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Gestion des demandes d'annulation de cours et messages
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
          >
            <option value="all">Tous</option>
            <option value="unread">Non lus</option>
            <option value="processed">Traitées</option>
            <option value="cancellation">Annulations</option>
          </select>
          <button
            onClick={loadMessages}
            disabled={loading}
            className="p-2.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Actualiser"
          >
            <FiRefreshCw
              className={`w-5 h-5 ${loading ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Messages List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
          <Loader size="lg" color="blue" />
        </div>
      ) : filteredMessages.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-slate-200/80 text-slate-400 italic text-sm">
          <Mail className="w-12 h-12 mx-auto mb-4 text-slate-300" />
          <p>Aucun message pour ce filtre.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <div className="divide-y divide-slate-100">
            {filteredMessages.map((message) => (
              <div
                key={message.idMes}
                onClick={() => handleViewMessage(message)}
                className={`px-5 py-4 hover:bg-slate-50/40 transition-colors cursor-pointer ${
                  message.statusMes === "unread" ? "bg-blue-50/30" : ""
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        message.type === "cancellation"
                          ? "bg-rose-50 text-rose-600"
                          : "bg-indigo-50 text-indigo-600"
                      }`}
                    >
                      {message.type === "cancellation" ? (
                        <FiXCircle className="w-5 h-5" />
                      ) : (
                        <Mail className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {message.texte}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {getTypeBadge(message.type)}
                        {getStatusBadge(message.statusMes)}
                        {message.cancellationDate && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[11px] font-medium">
                            <Calendar className="w-3 h-3 mr-1" />
                            {formatDate(message.cancellationDate)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm text-slate-500 whitespace-nowrap">
                      {formatDate(message.dateMes)}
                    </span>
                    {message.type === "cancellation" &&
                      message.statusMes !== "processed" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsProcessed(message.idMes);
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                        >
                          <FiCheckCircle className="w-3.5 h-3.5 inline mr-1" />
                          Marquer traitée
                        </button>
                      )}
                  </div>
                </div>

                {message.type === "cancellation" && message.reason && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <p className="text-sm text-slate-600">
                      <span className="font-medium text-slate-900">
                        Motif :{" "}
                      </span>
                      {message.reason}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Message Detail Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Détail du message
              </h3>
              <button
                onClick={() => setSelectedMessage(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <FiXCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {getTypeBadge(selectedMessage.type)}
                {getStatusBadge(selectedMessage.statusMes)}
              </div>

              <div className="bg-slate-50 p-4 rounded-xl">
                <p className="text-slate-700 whitespace-pre-wrap">
                  {selectedMessage.texte}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Enseignant</p>
                  <p className="font-medium text-slate-900">
                    {selectedMessage.nomEns} {selectedMessage.prenomEns}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Date d'envoi</p>
                  <p className="font-medium text-slate-900">
                    {formatDate(selectedMessage.dateMes)}
                  </p>
                </div>
                {selectedMessage.cancellationDate && (
                  <div>
                    <p className="text-slate-500">Date du cours annulé</p>
                    <p className="font-medium text-slate-900">
                      {formatDate(selectedMessage.cancellationDate)}
                    </p>
                  </div>
                )}
              </div>

              {selectedMessage.reason && (
                <div className="bg-rose-50 p-4 rounded-xl border border-rose-100">
                  <p className="text-sm font-medium text-rose-800 mb-2">
                    Motif de l'annulation :
                  </p>
                  <p className="text-slate-700">{selectedMessage.reason}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-slate-100">
                {selectedMessage.type === "cancellation" &&
                  selectedMessage.statusMes !== "processed" && (
                    <button
                      onClick={() =>
                        handleMarkAsProcessed(selectedMessage.idMes)
                      }
                      className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <FiCheckCircle className="w-4 h-4" />
                      Marquer comme traitée
                    </button>
                  )}
                <button
                  onClick={() => setSelectedMessage(null)}
                  className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
