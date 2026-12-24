import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  Send,
  Search,
  Loader2,
  AlertCircle,
  Clock,
  MessageSquare,
  Shield,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import teacherApi from "../../hooks/teacherApi";
import { formatDateTime } from "../../utils/dateUtils";
import { useAuth } from "../../context/AuthContext";
import { useMessageHub } from "../../hooks/useMessageHub";

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const normalizeRole = (rawRole = "") => {
  const r = String(rawRole).toLowerCase();
  if (r.includes("admin")) return "Admin";
  if (r.includes("responsable") || r.includes("planning")) return "Responsable";
  return "Enseignant";
};

export default function Messages() {
  const [messages, setMessages] = useState([]);
  const [peers, setPeers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("Tous");
  const [selectedPeerId, setSelectedPeerId] = useState(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const { user } = useAuth();
  const myId = user?.userId;

  const [typing, setTyping] = useState({});
  const timerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const {
    joinConversation,
    leaveConversation,
    startTyping,
    stopTyping,
    on,
    off,
  } = useMessageHub();

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError("");
      const [threadMessages, peersResponse] = await Promise.all([
        teacherApi.messages.getMyMessages(),
        teacherApi.messages.getPeers(),
      ]);
      setMessages(Array.isArray(threadMessages) ? threadMessages : []);
      setPeers(
        (peersResponse?.peers || []).map((peer) => ({
          id: peer.id,
          name: [peer.prenom, peer.nom].filter(Boolean).join(" ").trim() || "Utilisateur",
          role: normalizeRole(peer.role),
          email: peer.email,
        })),
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Erreur lors du chargement de la messagerie",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const conversations = useMemo(() => {
    const map = new Map();

    peers.forEach((peer) => {
      map.set(peer.id, {
        ...peer,
        messages: [],
        unreadCount: 0,
        lastMessage: "",
        lastDate: null,
      });
    });

    messages.forEach((msg) => {
      const peerId = msg.isOutbound ? msg.destinataireId : msg.expediteurId;
      if (!peerId) return;
      const peerName =
        (msg.isOutbound ? msg.destinataireNom : msg.expediteurNom) || "Contact";
      const peerRole = normalizeRole(
        msg.isOutbound ? msg.destinataireRole : msg.expediteurRole,
      );

      const existing = map.get(peerId) || {
        id: peerId,
        name: peerName,
        role: peerRole,
        messages: [],
        unreadCount: 0,
        lastMessage: "",
        lastDate: null,
      };

      existing.messages.push(msg);
      if (!msg.isOutbound && msg.statusMes === "unread") {
        existing.unreadCount += 1;
      }
      const msgTime = new Date(msg.dateMes || 0).getTime();
      const prevTime = existing.lastDate
        ? new Date(existing.lastDate).getTime()
        : -1;
      if (msgTime >= prevTime) {
        existing.lastDate = msg.dateMes;
        existing.lastMessage = msg.texte || "";
      }
      map.set(peerId, existing);
    });

    return Array.from(map.values()).sort((a, b) => {
      const ta = a.lastDate ? new Date(a.lastDate).getTime() : 0;
      const tb = b.lastDate ? new Date(b.lastDate).getTime() : 0;
      return tb - ta;
    });
  }, [peers, messages]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((peer) => {
      if (roleFilter !== "Tous" && peer.role !== roleFilter) return false;
      if (q) {
        const hay = [peer.name, peer.role, peer.lastMessage]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [conversations, roleFilter, searchQuery]);

  useEffect(() => {
    if (!selectedPeerId && filteredConversations.length > 0) {
      setSelectedPeerId(filteredConversations[0].id);
    } else if (
      selectedPeerId &&
      !filteredConversations.some((p) => p.id === selectedPeerId) &&
      filteredConversations.length > 0
    ) {
      setSelectedPeerId(filteredConversations[0].id);
    }
  }, [filteredConversations, selectedPeerId]);

  const selectedPeer =
    conversations.find((p) => p.id === selectedPeerId) || null;

  const threadMessages = useMemo(() => {
    if (!selectedPeer) return [];
    return [...selectedPeer.messages].sort(
      (a, b) => new Date(a.dateMes || 0) - new Date(b.dateMes || 0),
    );
  }, [selectedPeer]);

  // -------------------------------------------------------
  // SignalR : écoute temps réel
  // -------------------------------------------------------

  useEffect(() => {
    on("ReceiveMessage", (msg) => {
      if (!msg) return;

      setMessages((prev) => {
        if (prev.some((m) => m.idMes === msg.idMes)) return prev;

        return [
          ...prev,
          {
            ...msg,
            isOutbound: Boolean(msg.isOutbound),
            dateMes: msg.dateMes || new Date().toISOString(),
          },
        ];
      });
    });

    on("MessageRead", (id) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.idMes === id ? { ...m, statusMes: "read" } : m
        )
      );
    });

    on("MessageProcessed", (id) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.idMes === id ? { ...m, statusMes: "processed" } : m
        )
      );
    });

    on("UserTypingStart", (userId, name) => {
      if (!selectedPeer || userId === myId) return;

      setTyping((prev) => ({
        ...prev,
        [selectedPeer.id]: { userId, name, at: Date.now() },
      }));
    });

    on("UserTypingStop", (userId) => {
      if (!selectedPeer) return;

      setTyping((prev) => {
        const entry = prev[selectedPeer.id];
        if (!entry || entry.userId !== userId) return prev;

        const next = { ...prev };
        delete next[selectedPeer.id];
        return next;
      });
    });

    return () => {
      off("ReceiveMessage");
      off("MessageRead");
      off("MessageProcessed");
      off("UserTypingStart");
      off("UserTypingStop");
    };
  }, [on, off, selectedPeer, myId]);

  // -------------------------------------------------------
  // SignalR : groupes de conversation
  // -------------------------------------------------------

  useEffect(() => {
    if (selectedPeer) {
      joinConversation(selectedPeer.id);
    }

    return () => {
      if (selectedPeer) leaveConversation(selectedPeer.id);
      setTyping({});
    };
  }, [selectedPeer, selectedPeer?.id, joinConversation, leaveConversation]);

  // -------------------------------------------------------
  // SignalR : indicateurs d'écriture (debounce)
  // -------------------------------------------------------

  useEffect(() => {
    if (!selectedPeer || !draft.trim()) {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (selectedPeer) stopTyping(selectedPeer.id);
      return;
    }

    startTyping(selectedPeer.id);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      stopTyping(selectedPeer.id);
    }, 3000);
  }, [draft, selectedPeer, selectedPeer?.id, startTyping, stopTyping]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (selectedPeer) stopTyping(selectedPeer.id);
    };
  }, [selectedPeer, selectedPeer?.id, stopTyping]);

  // -------------------------------------------------------
  // Défilement automatique vers le bas
  // -------------------------------------------------------

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [threadMessages, selectedPeer, selectedPeer?.id]);

  const handleSelectPeer = async (peer) => {
    setSelectedPeerId(peer.id);
    const unread = peer.messages.filter(
      (m) => !m.isOutbound && m.statusMes === "unread",
    );
    if (unread.length === 0) return;
    setMessages((prev) =>
      prev.map((m) =>
        unread.some((u) => u.idMes === m.idMes)
          ? { ...m, statusMes: "read" }
          : m,
      ),
    );
    await Promise.allSettled(
      unread.map((m) => teacherApi.messages.markAsRead(m.idMes)),
    );
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !selectedPeer || sending) return;

    setSending(true);
    try {
      const created = await teacherApi.messages.sendMessage(
        selectedPeer.id,
        content,
        "general",
      );
      setMessages((prev) => {
        if (prev.some((m) => m.idMes === created.idMes)) return prev;
        return [...prev, created];
      });
      setDraft("");
      toast.success("Message envoyé.");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Impossible d'envoyer le message.",
      );
    } finally {
      setSending(false);
    }
  };

  const unreadCount = messages.filter(
    (m) => !m.isOutbound && m.statusMes === "unread",
  ).length;

  const roleBadgeClass = (role) =>
    role === "Admin"
      ? "bg-ift-background text-ift-primary border-ift-border"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-ift-white p-6 rounded-2xl shadow-xs border-b-2 border-ift-primary">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-ift-primary text-ift-white flex items-center justify-center shrink-0 shadow-xs">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ift-text">
                Messagerie
              </h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ift-background text-ift-primary border border-ift-border">
                  {unreadCount} non lu{unreadCount > 1 ? "s" : ""}
                </span>
              )}
            </div>
            <p className="text-sm text-ift-muted mt-1">
              Échangez avec l&apos;administration et le responsable
              pédagogique.
            </p>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        <aside className="lg:col-span-5 xl:col-span-4 border-b lg:border-b-0 lg:border-r border-ift-border flex flex-col bg-ift-background/50">
          <div className="p-4 border-b border-ift-border bg-ift-white space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-ift-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un contact..."
                className="input pl-9 pr-8 w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ift-muted hover:text-ift-text cursor-pointer"
                  title="Effacer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {["Tous", "Admin", "Responsable"].map((role) => {
                const active = roleFilter === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setRoleFilter(role)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      active
                        ? "bg-ift-primary text-ift-white"
                        : "bg-ift-background text-ift-muted hover:bg-ift-border"
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-ift-border">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-3 animate-pulse">
                    <div className="w-10 h-10 bg-ift-border rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-ift-border rounded w-1/2" />
                      <div className="h-3 bg-ift-border rounded w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="py-14 px-6 text-center text-sm text-ift-muted">
                <AlertCircle className="w-8 h-8 mx-auto mb-3" />
                <p>{error}</p>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="py-14 px-6 text-center text-sm text-ift-muted">
                Aucun contact trouvé.
              </div>
            ) : (
              filteredConversations.map((peer) => {
                const isSelected = peer.id === selectedPeer?.id;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => handleSelectPeer(peer)}
                    className={`w-full text-left px-4 py-3.5 transition flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-ift-background border-l-4 border-l-ift-primary"
                        : "bg-ift-white hover:bg-ift-background border-l-4 border-l-transparent"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-ift-background text-ift-primary border border-ift-border flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {getInitials(peer.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-ift-text truncate">
                          {peer.name}
                        </span>
                        {peer.lastDate && (
                          <span className="text-[11px] text-ift-muted shrink-0">
                            {formatDateTime(peer.lastDate)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${roleBadgeClass(peer.role)}`}
                        >
                          {peer.role === "Admin" ? (
                            <Shield className="w-3 h-3" />
                          ) : (
                            <User className="w-3 h-3" />
                          )}
                          {peer.role === "Admin"
                            ? "Administration"
                            : "Responsable"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <p className="text-xs text-ift-muted truncate">
                          {peer.lastMessage || "Démarrer une conversation"}
                        </p>
                        {peer.unreadCount > 0 && (
                          <span className="w-5 h-5 rounded-full bg-ift-primary text-ift-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {peer.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="lg:col-span-7 xl:col-span-8 flex flex-col bg-ift-white">
          {!selectedPeer ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="w-12 h-12 mb-3 text-ift-border" />
              <p className="text-sm font-medium text-ift-text">
                Sélectionnez un contact à gauche
              </p>
              <p className="text-xs text-ift-muted mt-1">
                Vos échanges avec l&apos;administration apparaîtront ici.
              </p>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-ift-border flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-ift-background text-ift-primary border border-ift-border flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(selectedPeer.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-ift-text truncate">
                      {selectedPeer.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${roleBadgeClass(selectedPeer.role)}`}
                    >
                      {selectedPeer.role === "Admin" ? (
                        <Shield className="w-3 h-3" />
                      ) : (
                        <User className="w-3 h-3" />
                      )}
                      {selectedPeer.role === "Admin"
                        ? "Administration"
                        : "Responsable"}
                    </span>
                  </div>
                  <p className="text-xs text-ift-muted">
                    {threadMessages.length} message
                    {threadMessages.length > 1 ? "s" : ""} dans la conversation
                  </p>

                  {selectedPeer &&
                    typing[selectedPeer.id] &&
                    typing[selectedPeer.id].userId !== myId && (
                      <p className="text-xs text-ift-primary font-medium mt-1">
                        {typing[selectedPeer.id].name} est en train d’écrire un
                        message…
                      </p>
                    )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-ift-background/40">
                {threadMessages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-ift-muted">
                    Aucun message dans cette conversation pour le moment.
                  </div>
                ) : (
                  threadMessages.map((msg) => {
                    const isCancellation = msg.type === "cancellation";
                    return (
                      <div
                        key={msg.idMes}
                        className={`flex flex-col ${
                          msg.isOutbound ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-xl rounded-2xl px-4 py-3 shadow-xs border ${
                            msg.isOutbound
                              ? "bg-ift-primary border-ift-primary text-ift-white"
                              : "bg-ift-white border-ift-border text-ift-text"
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            {isCancellation && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700 border border-amber-200">
                                Annulation
                              </span>
                            )}
                            {msg.statusMes === "unread" && !msg.isOutbound && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-ift-background text-ift-primary border border-ift-border">
                                Non lu
                              </span>
                            )}
                            {msg.statusMes === "processed" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Traitée
                              </span>
                            )}
                          </div>
                          <p className="text-sm whitespace-pre-wrap leading-relaxed">
                            {msg.texte}
                          </p>
                          {isCancellation && msg.reason && (
                            <div
                              className={`mt-2.5 pt-2.5 border-t text-xs rounded-xl p-2.5 ${
                                msg.isOutbound
                                  ? "border-ift-white/30 bg-ift-white/10"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                              }`}
                            >
                              <span className="font-semibold">Motif : </span>
                              {msg.reason}
                            </div>
                          )}
                          <div
                            className={`mt-2 flex items-center gap-1.5 text-[11px] ${
                              msg.isOutbound ? "text-ift-white/70" : "text-ift-muted"
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            <span>{formatDateTime(msg.dateMes)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-ift-border bg-ift-white flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => {
                    if (selectedPeer) stopTyping(selectedPeer.id);
                  }}
                  placeholder={`Écrire à ${selectedPeer.name}...`}
                  className="input flex-1"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="btn-primary inline-flex items-center gap-2 shrink-0 disabled:opacity-40"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Envoyer</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
