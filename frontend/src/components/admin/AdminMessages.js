import React, {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";

import {
  FiCheckCircle,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiX,
  FiUser,
  FiShield,
  FiMessageSquare,
  FiMoreHorizontal,
} from "react-icons/fi";

import api from "../../hooks/api";
import { useAuth } from "../../context/AuthContext";
import { useMessageHub } from "../../hooks/useMessageHub";
import { toast } from "sonner";
import { Loader } from "../spin/Spinner";

// ---------------------------------------------------------
// Helpers
// ---------------------------------------------------------

const formatShortTime = (dateStr) => {
  if (!dateStr) return "";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();

  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === yesterday.toDateString()) {
    return "Hier";
  }

  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
};

const formatDaySeparator = (dateStr) => {
  if (!dateStr) return "";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();

  if (date.toDateString() === today.toDateString()) {
    return "Aujourd'hui";
  }

  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === yesterday.toDateString()) {
    return "Hier";
  }

  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const normalizeRole = (rawRole = "") => {
  const role = String(rawRole).toLowerCase();

  if (role.includes("admin")) return "Admin";

  if (
    role.includes("edt") ||
    role.includes("responsable") ||
    role.includes("planning")
  ) {
    return "Responsable EDT";
  }

  return "Enseignant";
};

const getRoleGroup = (role) => {
  return role === "Enseignant" ? "Enseignants" : "Administration";
};

// ---------------------------------------------------------
// Composant principal
// ---------------------------------------------------------

export default function AdminMessages() {
  const [messages, setMessages] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [myCategory, setMyCategory] = useState("");

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [roleFilter, setRoleFilter] = useState("Tous");
  const [statusFilter, setStatusFilter] = useState("all");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPeerId, setSelectedPeerId] = useState(null);
  const [draft, setDraft] = useState("");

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

  // -------------------------------------------------------
  // Chargement des messages et interlocuteurs
  // -------------------------------------------------------

  const loadMessages = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/messages/me");
      const list = Array.isArray(res.data) ? res.data : [];

      setMessages(list);

      try {
        const peersRes = await api.get("/messages/peers");

        if (peersRes.data?.myCategory) {
          setMyCategory(peersRes.data.myCategory);
        }

        if (Array.isArray(peersRes.data?.peers)) {
          setActiveUsers(peersRes.data.peers);
        }
      } catch {
        // Repli sur les interlocuteurs présents dans les messages.
        setActiveUsers([]);
      }
    } catch (err) {
      console.error("Erreur chargement messages:", err);

      toast.error("Erreur", {
        description: "Impossible de charger les messages.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // -------------------------------------------------------
  // Construction de la liste des interlocuteurs
  // -------------------------------------------------------

  const peers = useMemo(() => {
    const map = new Map();

    // Utilisateurs actifs retournés par l'API.
    activeUsers.forEach((user) => {
      const statusVal = String(
        user.statut ?? user.status ?? "ACTIVE",
      ).toUpperCase();

      if (statusVal && statusVal !== "ACTIVE" && statusVal !== "ACTIF") {
        return;
      }

      const role = normalizeRole(
        user.role || user.typeRole || user.fonction || "Enseignant",
      );

      if (!["Admin", "Responsable EDT", "Enseignant"].includes(role)) {
        return;
      }

      const id = String(
        user.id ?? user.idUtilisateur ?? user.idEns ?? user.email,
      );

      const fullName =
        user.nomComplet ||
        [user.prenom, user.nom].filter(Boolean).join(" ") ||
        user.nomEns ||
        "Utilisateur";

      map.set(id, {
        id,
        name: fullName,
        role,
        isActive: true,
        lastMessage: "Aucun message échangé",
        lastDate: null,
        unreadCount: 0,
        messages: [],
      });
    });

    // Enrichissement avec les messages.
    messages.forEach((msg) => {
      const outbound = Boolean(msg.isOutbound);

      const peerId = outbound ? msg.destinataireId : msg.expediteurId;

      if (!peerId) return;

      const fullName =
        (outbound ? msg.destinataireNom : msg.expediteurNom) ||
        [msg.prenomEns, msg.nomEns].filter(Boolean).join(" ").trim() ||
        msg.expediteurNom ||
        "Utilisateur";

      const role = normalizeRole(
        (outbound ? msg.destinataireRole : msg.expediteurRole) ||
          msg.roleExpediteur ||
          msg.role ||
          "Enseignant",
      );

      const id = String(peerId);

      const existing = map.get(id) || {
        id,
        name: fullName,
        role,
        isActive: true,
        lastMessage: "",
        lastDate: null,
        unreadCount: 0,
        messages: [],
      };

      existing.messages.push(msg);

      if (msg.statusMes === "unread") {
        existing.unreadCount += 1;
      }

      const msgTime = new Date(msg.dateMes || 0).getTime();

      const previousTime = existing.lastDate
        ? new Date(existing.lastDate).getTime()
        : -1;

      if (msgTime >= previousTime) {
        existing.lastDate = msg.dateMes;
        existing.lastMessage = msg.texte || "";
      }

      map.set(id, existing);
    });

    return Array.from(map.values()).sort((a, b) => {
      const dateA = a.lastDate ? new Date(a.lastDate).getTime() : 0;

      const dateB = b.lastDate ? new Date(b.lastDate).getTime() : 0;

      return dateB - dateA;
    });
  }, [activeUsers, messages]);

  // -------------------------------------------------------
  // Filtres des interlocuteurs
  // -------------------------------------------------------

  const filteredPeers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return peers.filter((peer) => {
      // Filtre par groupe de rôle.
      if (roleFilter !== "Tous" && getRoleGroup(peer.role) !== roleFilter) {
        return false;
      }

      // Filtre par statut.
      if (statusFilter === "unread" && peer.unreadCount === 0) {
        return false;
      }

      if (
        statusFilter === "processed" &&
        !peer.messages.some((message) => message.statusMes === "processed")
      ) {
        return false;
      }

      if (
        statusFilter === "cancellation" &&
        !peer.messages.some((message) => message.type === "cancellation")
      ) {
        return false;
      }

      // Recherche.
      if (query) {
        const haystack = [peer.name, peer.role, peer.lastMessage]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [peers, roleFilter, statusFilter, searchQuery]);

  // -------------------------------------------------------
  // Gestion de la conversation sélectionnée
  // -------------------------------------------------------

  useEffect(() => {
    if (filteredPeers.length === 0) {
      setSelectedPeerId(null);
      return;
    }

    const selectedStillExists = filteredPeers.some(
      (peer) => peer.id === selectedPeerId,
    );

    if (!selectedStillExists) {
      setSelectedPeerId(filteredPeers[0].id);
    }
  }, [filteredPeers, selectedPeerId]);

  const selectedPeer = useMemo(
    () => peers.find((peer) => peer.id === selectedPeerId) || null,
    [peers, selectedPeerId],
  );

  // -------------------------------------------------------
  // Onglets de rôle autorisés
  // -------------------------------------------------------

  const peerRoleTabs = useMemo(() => {
    if (myCategory === "Admin") {
      return ["Tous", "Responsable EDT", "Enseignant"];
    }

    if (myCategory === "Responsable") {
      return ["Tous", "Admin", "Enseignant"];
    }

    if (myCategory === "Enseignant") {
      return ["Tous", "Admin", "Responsable EDT"];
    }

    return ["Tous", "Admin", "Responsable EDT", "Enseignant"];
  }, [myCategory]);

  const availableRoleGroups = useMemo(() => {
    const groups = ["Tous"];

    if (
      peerRoleTabs.includes("Admin") ||
      peerRoleTabs.includes("Responsable EDT")
    ) {
      groups.push("Administration");
    }

    if (peerRoleTabs.includes("Enseignant")) {
      groups.push("Enseignants");
    }

    return groups;
  }, [peerRoleTabs]);

  useEffect(() => {
    if (!availableRoleGroups.includes(roleFilter)) {
      setRoleFilter("Tous");
    }
  }, [availableRoleGroups, roleFilter]);

  // -------------------------------------------------------
  // Informations de la page
  // -------------------------------------------------------

  const subtitle =
    myCategory === "Admin"
      ? "Échangez avec les responsables et les enseignants, et suivez les demandes d'annulation."
      : myCategory === "Responsable"
        ? "Échangez avec l'administration et les enseignants, et suivez les demandes d'annulation."
        : "Échangez avec l'administration et les responsables.";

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
        prev.map((m) => (m.idMes === id ? { ...m, statusMes: "read" } : m)),
      );
    });

    on("MessageProcessed", (id) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.idMes === id ? { ...m, statusMes: "processed" } : m,
        ),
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
      messagesEndRef.current.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [threadMessages, selectedPeer, selectedPeer?.id]);

  const administrationCount = peers.filter(
    (peer) => getRoleGroup(peer.role) === "Administration",
  ).length;

  const teachersCount = peers.filter(
    (peer) => peer.role === "Enseignant",
  ).length;

  // -------------------------------------------------------
  // Gestion des messages
  // -------------------------------------------------------

  const handleMarkAsRead = async (messageId) => {
    try {
      await api.put(`/messages/${messageId}/read`);

      setMessages((prev) =>
        prev.map((message) =>
          message.idMes === messageId
            ? { ...message, statusMes: "read" }
            : message,
        ),
      );
    } catch (err) {
      console.error("Erreur:", err);
    }
  };

  const handleSelectPeer = (peer) => {
    setSelectedPeerId(peer.id);

    peer.messages.forEach((message) => {
      if (message.statusMes === "unread") {
        handleMarkAsRead(message.idMes);
      }
    });
  };

  const handleMarkAsProcessed = async (messageId) => {
    try {
      await api.put(`/messages/${messageId}/processed`);

      setMessages((prev) =>
        prev.map((message) =>
          message.idMes === messageId
            ? { ...message, statusMes: "processed" }
            : message,
        ),
      );

      toast.success("Traitée", {
        description: "Le message a été marqué comme traité.",
        duration: 2000,
      });
    } catch {
      toast.error("Erreur", {
        description: "Impossible de marquer comme traité.",
      });
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();

    const content = draft.trim();

    if (!content || !selectedPeer || sending) return;

    setSending(true);

    try {
      const res = await api.post("/messages", {
        destinataireId: selectedPeer.id,
        texte: content,
        type: "general",
      });

      const created = res.data || {
        idMes: `local-${Date.now()}`,
        texte: content,
        type: "general",
        statusMes: "read",
        dateMes: new Date().toISOString(),
        isOutbound: true,
      };

      setMessages((prev) => {
        if (prev.some((m) => m.idMes === created.idMes)) return prev;
        return [...prev, { ...created, isOutbound: true }];
      });

      setDraft("");
    } catch {
      toast.error("Erreur", {
        description: "Impossible d'envoyer le message.",
      });
    } finally {
      setSending(false);
    }
  };

  // -------------------------------------------------------
  // Styles et badges
  // -------------------------------------------------------

  const getRoleBadgeClass = (role) => {
    if (role === "Admin") {
      return "bg-indigo-50 text-[#19256c] border-indigo-100";
    }

    if (role === "Responsable EDT") {
      return "bg-sky-50 text-sky-700 border-sky-100";
    }

    return "bg-emerald-50 text-emerald-700 border-emerald-100";
  };

  // -------------------------------------------------------
  // Affichage
  // -------------------------------------------------------

  return (
    <div className="min-h-screen p-3 sm:p-5 lg:p-6 font-sans">
      <div className="max-w-[1600px] mx-auto space-y-4">
        {/* -------------------------------------------------
          EN-TÊTE
      ------------------------------------------------- */}
        <header className="bg-white border border-slate-200/90 rounded-2xl px-4 py-4 sm:px-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#E8EEFC] border border-blue-100 flex items-center justify-center shrink-0">
              <FiMessageSquare className="w-6 h-6 sm:w-7 sm:h-7 text-[#19256c]" />
            </div>

            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 truncate">
                Messages
              </h1>
              <p className="text-xs sm:text-sm text-[#19256c] mt-0.5 truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadMessages}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#19256c] hover:bg-[#243783] disabled:opacity-60 transition shadow-sm shrink-0 cursor-pointer"
          >
            <FiRefreshCw
              className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
            />
            Actualiser
          </button>
        </header>

        {/* -------------------------------------------------
          CONTENEUR PRINCIPAL
      ------------------------------------------------- */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] min-h-[650px] lg:h-[calc(100vh-205px)]">
          {/* =================================================
            COLONNE GAUCHE : LISTE DES DISCUSSIONS
        ================================================= */}
          <aside className="flex flex-col min-h-[340px] lg:min-h-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white">
            {/* Recherche et filtres */}
            <div className="p-4 border-b border-slate-200/80 space-y-3 bg-slate-50/40">
              {/* Recherche */}
              <div className="relative">
                <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />

                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher une discussion..."
                  className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19256c]/15 focus:border-[#19256c] transition"
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                    title="Effacer la recherche"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Onglets de catégories */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {availableRoleGroups.map((group) => {
                  const active = roleFilter === group;

                  const count =
                    group === "Tous"
                      ? peers.length
                      : group === "Administration"
                        ? administrationCount
                        : teachersCount;

                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() => setRoleFilter(group)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                        active
                          ? "bg-[#19256c] text-white border-[#19256c] shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                      }`}
                    >
                      <span>{group}</span>
                      <span
                        className={`text-[11px] ${
                          active ? "text-white/80" : "text-slate-400"
                        }`}
                      >
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compteur et filtre de statut */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-xs font-medium text-slate-500">
                  {filteredPeers.length} discussion
                  {filteredPeers.length > 1 ? "s" : ""}
                </span>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filtrer par statut de message"
                  className="max-w-[165px] px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#19256c]/15 focus:border-[#19256c] transition"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="unread">Non lus</option>
                  <option value="processed">Traités</option>
                  <option value="cancellation">Annulations</option>
                </select>
              </div>
            </div>

            {/* Liste des interlocuteurs */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader size="md" color="blue" />
                </div>
              ) : filteredPeers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#E8EEFC] flex items-center justify-center mb-3">
                    <FiMessageSquare className="w-6 h-6 text-[#19256c]" />
                  </div>

                  <p className="text-sm font-semibold text-slate-800">
                    Aucune discussion trouvée
                  </p>

                  <p className="text-xs text-slate-400 mt-1 max-w-[240px]">
                    Essayez de modifier votre recherche ou vos filtres.
                  </p>
                </div>
              ) : (
                filteredPeers.map((peer) => {
                  const isSelected = peer.id === selectedPeer?.id;
                  const isAdministration =
                    getRoleGroup(peer.role) === "Administration";
                  const hasUnread = peer.unreadCount > 0;

                  return (
                    <button
                      key={peer.id}
                      type="button"
                      onClick={() => handleSelectPeer(peer)}
                      className={`w-full text-left px-4 py-3.5 transition flex items-start gap-3 border-l-[3px] cursor-pointer ${
                        isSelected
                          ? "bg-[#E8EEFC]/65 border-l-[#19256c]"
                          : "bg-white hover:bg-slate-50/90 border-l-transparent"
                      }`}
                    >
                      {/* Avatar */}
                      <div className="relative shrink-0 mt-0.5">
                        <div
                          className={`w-11 h-11 rounded-full border flex items-center justify-center transition ${
                            isSelected
                              ? "bg-white border-blue-200 text-[#19256c]"
                              : "bg-[#E8EEFC] border-blue-100 text-[#19256c]"
                          }`}
                        >
                          {isAdministration ? (
                            <FiShield className="w-5 h-5" />
                          ) : (
                            <FiUser className="w-5 h-5" />
                          )}
                        </div>

                        {peer.isActive && (
                          <span className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white absolute -bottom-0.5 -right-0.5" />
                        )}
                      </div>

                      {/* Informations */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm truncate ${
                              hasUnread || isSelected
                                ? "font-bold text-slate-950"
                                : "font-semibold text-slate-800"
                            }`}
                          >
                            {peer.name}
                          </span>

                          <span
                            className={`text-[11px] shrink-0 ${
                              hasUnread
                                ? "font-semibold text-[#19256c]"
                                : "text-slate-400"
                            }`}
                          >
                            {formatShortTime(peer.lastDate)}
                          </span>
                        </div>

                        <div className="mt-1">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${getRoleBadgeClass(
                              peer.role,
                            )}`}
                          >
                            {peer.role}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-1.5">
                          <p
                            className={`text-xs truncate ${
                              hasUnread
                                ? "font-medium text-slate-800"
                                : "text-slate-500"
                            }`}
                          >
                            {peer.lastMessage || "Démarrer une conversation"}
                          </p>

                          {hasUnread && (
                            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#19256c] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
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

          {/* =================================================
            COLONNE DROITE : CONVERSATION
        ================================================= */}
          <section className="flex flex-col min-h-[500px] lg:min-h-0 bg-white">
            {!selectedPeer ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-3xl bg-[#E8EEFC] border border-blue-100 flex items-center justify-center mb-4">
                  <FiMessageSquare className="w-8 h-8 text-[#19256c]" />
                </div>

                <h3 className="text-base font-semibold text-slate-900">
                  Aucune conversation sélectionnée
                </h3>

                <p className="text-sm text-slate-500 mt-1 max-w-sm">
                  Sélectionnez une discussion dans la liste pour consulter les
                  messages et répondre à votre interlocuteur.
                </p>
              </div>
            ) : (
              <>
                {/* -------------------------------------------------
                  EN-TÊTE DE CONVERSATION
              ------------------------------------------------- */}
                <div className="px-5 py-3.5 border-b border-slate-200/80 flex items-center justify-between gap-3 bg-white">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#E8EEFC] border border-blue-100 flex items-center justify-center text-[#19256c] shrink-0">
                      {getRoleGroup(selectedPeer.role) === "Administration" ? (
                        <FiShield className="w-5 h-5" />
                      ) : (
                        <FiUser className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-slate-950 truncate leading-snug">
                        {selectedPeer.name}
                      </h2>

                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-xs text-slate-500">
                          {selectedPeer.role}
                        </span>

                        <span className="text-slate-300">•</span>

                        <span className="text-xs text-slate-500">
                          {threadMessages.length} message
                          {threadMessages.length > 1 ? "s" : ""}
                        </span>
                      </div>

                      {selectedPeer &&
                        typing[selectedPeer.id] &&
                        typing[selectedPeer.id].userId !== myId && (
                          <p className="text-[11px] text-[#19256c] font-medium mt-1">
                            {typing[selectedPeer.id].name} est en train d'écrire
                            un message…
                          </p>
                        )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="p-2 rounded-xl text-slate-500 hover:bg-[#E8EEFC]/70 hover:text-[#19256c] transition cursor-pointer"
                    title="Options de conversation"
                    aria-label="Options de conversation"
                  >
                    <FiMoreHorizontal className="w-5 h-5" />
                  </button>
                </div>

                {/* HISTORIQUE DES MESSAGES */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 bg-slate-50/30">
                  {threadMessages.length === 0 ? (
                    <div className="h-full min-h-[250px] flex flex-col items-center justify-center text-center">
                      <div className="w-12 h-12 rounded-2xl bg-[#E8EEFC] flex items-center justify-center mb-3">
                        <FiMessageSquare className="w-6 h-6 text-[#19256c]" />
                      </div>
                      <p className="text-sm font-medium text-slate-700">
                        Aucun message dans cette conversation.
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Envoyez un premier message pour commencer.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      {threadMessages.map((msg, index) => {
                        const isOutbound = Boolean(msg.isOutbound);
                        const isCancellation = msg.type === "cancellation";

                        const previousMessage = threadMessages[index - 1];
                        const nextMessage = threadMessages[index + 1];

                        const showDateSeparator =
                          !previousMessage ||
                          new Date(previousMessage.dateMes).toDateString() !==
                            new Date(msg.dateMes).toDateString();

                        const isLastInGroup =
                          !nextMessage ||
                          Boolean(nextMessage.isOutbound) !== isOutbound ||
                          new Date(nextMessage.dateMes).toDateString() !==
                            new Date(msg.dateMes).toDateString();

                        return (
                          <React.Fragment key={msg.idMes || index}>
                            {/* Séparateur de date */}
                            {showDateSeparator && (
                              <div className="flex justify-center my-3">
                                <span className="px-3 py-1 rounded-full bg-white border border-slate-200/80 text-[11px] font-medium text-slate-500 shadow-2xs">
                                  {formatDaySeparator(msg.dateMes)}
                                </span>
                              </div>
                            )}

                            {/* Ligne du message */}
                            <div
                              className={`flex items-end gap-2 ${
                                isOutbound ? "justify-end" : "justify-start"
                              } ${isLastInGroup ? "mb-1.5" : ""}`}
                            >
                              {/* Avatar uniquement pour les messages reçus */}
                              {!isOutbound && (
                                <div className="w-8 h-8 rounded-full bg-[#E8EEFC] text-[#19256c] flex items-center justify-center shrink-0 mb-4">
                                  {isLastInGroup ? (
                                    getRoleGroup(selectedPeer.role) ===
                                    "Administration" ? (
                                      <FiShield className="w-4 h-4" />
                                    ) : (
                                      <FiUser className="w-4 h-4" />
                                    )
                                  ) : (
                                    <span className="w-2 h-2 rounded-full bg-[#19256c]/30" />
                                  )}
                                </div>
                              )}

                              <div
                                className={`max-w-[85%] sm:max-w-[70%] flex flex-col ${
                                  isOutbound ? "items-end" : "items-start"
                                }`}
                              >
                                {/* Indication discrète des demandes d'annulation */}
                                {isCancellation && (
                                  <span className="text-[11px] text-rose-600 font-semibold mb-1 px-2">
                                    Demande d'annulation
                                  </span>
                                )}

                                {/* Bulle du message */}
                                <div
                                  className={`px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                                    isOutbound
                                      ? "bg-[#19256c] text-white rounded-2xl rounded-br-md"
                                      : "bg-[#F0F2F5] text-slate-900 rounded-2xl rounded-bl-md"
                                  }`}
                                >
                                  {msg.texte}
                                </div>

                                {/* Motif d'annulation */}
                                {isCancellation && msg.reason && (
                                  <p className="text-xs text-slate-600 mt-1 px-2">
                                    Motif : {msg.reason}
                                  </p>
                                )}

                                {/* Action de traitement */}
                                {isCancellation &&
                                  myCategory !== "Enseignant" &&
                                  msg.statusMes !== "processed" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMarkAsProcessed(msg.idMes)
                                      }
                                      className="inline-flex items-center text-xs font-medium text-emerald-700 hover:text-emerald-800 mt-1 px-2 cursor-pointer"
                                    >
                                      <FiCheckCircle className="w-3.5 h-3.5 mr-1" />
                                      Marquer comme traitée
                                    </button>
                                  )}

                                {/* Statut et heure */}
                                <span className="text-[10px] text-slate-400 mt-1 px-2">
                                  {formatShortTime(msg.dateMes)}
                                  {msg.statusMes === "processed" &&
                                    " · Traitée"}
                                </span>
                              </div>
                            </div>
                          </React.Fragment>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>

                {/* ZONE DE SAISIE */}
                <form
                  onSubmit={handleSendReply}
                  className="px-4 py-3 border-t border-slate-200/80 bg-white flex items-center gap-2.5"
                >
                  <div className="flex-1 flex items-center bg-[#F0F2F5] border border-transparent focus-within:border-[#19256c]/30 focus-within:bg-white rounded-full px-4 py-1 transition">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={() => {
                        if (selectedPeer) stopTyping(selectedPeer.id);
                      }}
                      placeholder="Écrire un message..."
                      className="flex-1 min-w-0 py-2 bg-transparent text-sm text-slate-800 placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    className={`w-10 h-10 flex items-center justify-center rounded-full transition shrink-0 ${
                      draft.trim() && !sending
                        ? "bg-[#19256c] text-white hover:bg-[#243783] shadow-xs cursor-pointer"
                        : "text-[#19256c] hover:bg-[#E8EEFC] disabled:opacity-40 disabled:cursor-not-allowed"
                    }`}
                    aria-label="Envoyer le message"
                  >
                    <FiSend className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
