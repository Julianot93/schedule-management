import { useEffect, useRef, useCallback, useState } from "react";

import { HubConnectionBuilder } from "@microsoft/signalr";

import { useAuth } from "../context/AuthContext";

const apiUrl = process.env.REACT_APP_API_URL || "/api";
const base = apiUrl.endsWith("/api") ? apiUrl.slice(0, -4) : apiUrl.replace(/\/+$/, "");
const hubUrl = base ? `${base}/hubs/messages` : "/hubs/messages";

export function useMessageHub() {
  const { user } = useAuth();

  const connectionRef = useRef(null);
  const callbacksRef = useRef(new Map());
  const [connected, setConnected] = useState(false);

  const on = useCallback((event, cb) => {
    callbacksRef.current.set(event, cb);
    const conn = connectionRef.current;
    if (conn) conn.on(event, cb);
  }, []);

  const off = useCallback((event) => {
    const cb = callbacksRef.current.get(event);
    callbacksRef.current.delete(event);
    const conn = connectionRef.current;
    if (conn && cb) conn.off(event, cb);
  }, []);

  const invoke = useCallback(
    (method, ...args) => {
      const conn = connectionRef.current;
      if (!conn || conn.state !== "Connected") {
        return Promise.resolve();
      }
      return conn.invoke(method, ...args).catch(() => {});
    },
    []
  );

  const joinConversation = useCallback(
    (peerId) => invoke("JoinConversation", peerId),
    [invoke]
  );

  const leaveConversation = useCallback(
    (peerId) => invoke("LeaveConversation", peerId),
    [invoke]
  );

  const startTyping = useCallback(
    (peerId) => invoke("StartTyping", peerId),
    [invoke]
  );

  const stopTyping = useCallback(
    (peerId) => invoke("StopTyping", peerId),
    [invoke]
  );

  useEffect(() => {
    if (!user || !user.userId) {
      setConnected(false);
      return;
    }

    const connection = new HubConnectionBuilder()
      .withUrl(hubUrl, { withCredentials: true })
      .withAutomaticReconnect()
      .build();

    for (const [event, cb] of callbacksRef.current) {
      connection.on(event, cb);
    }

    connection
      .start()
      .then(() => setConnected(true))
      .catch((err) => {
        console.warn("SignalR : échec de connexion", err);
        setConnected(false);
      });

    connectionRef.current = connection;

    return () => {
      connection.stop().catch(() => {});
      connectionRef.current = null;
      setConnected(false);
    };
  }, [user]);

  return {
    connected,
    hubUrl,
    invoke,
    joinConversation,
    leaveConversation,
    startTyping,
    stopTyping,
    on,
    off,
  };
}
