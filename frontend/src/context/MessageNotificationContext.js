import { createContext, useContext, useState, useEffect, useCallback } from "react";

import { HubConnectionBuilder } from "@microsoft/signalr";
import { toast } from "sonner";

import { useAuth } from "../context/AuthContext";

const apiUrl = process.env.REACT_APP_API_URL || "/api";
const base = apiUrl.endsWith("/api") ? apiUrl.slice(0, -4) : apiUrl.replace(/\/+$/, "");
const hubUrl = base ? `${base}/hubs/messages` : "/hubs/messages";

const MessageNotificationContext = createContext(undefined);

export function MessageNotificationProvider({ children }) {
  const { user, role } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const markNotificationSeen = useCallback(() => {
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    let connection = null;
    let mounted = true;

    const start = () => {
      const userId = user?.userId;
      if (!userId || !mounted) return;

      connection = new HubConnectionBuilder()
        .withUrl(hubUrl, { withCredentials: true })
        .withAutomaticReconnect()
        .build();

      connection.on("ReceiveMessage", (msg) => {
        if (!msg || !mounted) return;

        const isOutbound = Boolean(msg.isOutbound);
        if (isOutbound) return;

        const expediteurNom =
          msg.expediteurNom || msg.expediteurId || "Un contact";
        const texte = msg.texte || "";

        toast("Nouveau message", {
          description: `${expediteurNom}: ${texte}`,
          duration: 5000,
          richColors: true,
          action: {
            label: "Voir",
            onClick: () => {
              markNotificationSeen();
              window.location.href =
                role === "teacher" ? "/teacher/messages" : "/admin/messages";
            },
          },
        });

        setUnreadCount((prev) => prev + 1);
      });

      connection.start().catch((err) => {
        console.warn("MessageNotification : SignalR indisponible", err);
      });
    };

    start();

    return () => {
      mounted = false;
      if (connection) {
        connection.stop().catch(() => {});
      }
    };
  }, [user, markNotificationSeen]);

  const value = { unreadCount, markNotificationSeen };

  return (
    <MessageNotificationContext.Provider value={value}>
      {children}
    </MessageNotificationContext.Provider>
  );
}

export function useMessageNotification() {
  const context = useContext(MessageNotificationContext);
  if (context === undefined) {
    throw new Error("useMessageNotification must be used within a MessageNotificationProvider");
  }
  return context;
}
