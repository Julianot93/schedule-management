import api from "../hooks/api";
import { useState, useEffect, useCallback } from "react";

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async (filter = null) => {
    setLoading(true);
    try {
      const res = await api.get("/notifications", { params: filter ? { filter } : undefined });
      setNotifications(res.data || []);
    } catch (err) {
      console.error("Erreur chargement notifications:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await api.get("/notifications/unread-count");
      setUnreadCount(res.data || 0);
    } catch (err) {
      console.error("Erreur chargement count:", err);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    fetchUnreadCount();
  }, [fetchNotifications, fetchUnreadCount]);

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.idNotification === id ? { ...n, estLu: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error("Erreur marquage lu:", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, estLu: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Erreur marquage tout lu:", err);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.idNotification !== id));
    } catch (err) {
      console.error("Erreur suppression:", err);
    }
  };

  return {
    notifications,
    unreadCount,
    loading,
    refetch: () => {
      fetchNotifications();
      fetchUnreadCount();
    },
    markAsRead,
    markAllAsRead,
    deleteNotification,
    fetchNotifications
  };
};
