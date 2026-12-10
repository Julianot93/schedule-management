import api from "./api";

const teacherApi = {
  // Schedule (EDT) API
  schedule: {
    getMySchedule: async (week) => {
      const params = week ? { week } : {};
      const response = await api.get("/edt/teacher/my-schedule", { params });
      return response.data;
    },

    getByWeek: async (week) => {
      const response = await api.get("/edt/teacher/my-schedule", { params: { week } });
      return response.data;
    },

    getByDateRange: async (startDate, endDate) => {
      const response = await api.get("/edt/teacher/my-schedule", {
        params: { startDate, endDate },
      });
      return response.data;
    },
  },

  // Availability API
  availability: {
    getMyAvailabilities: async (week) => {
      const params = week ? { week } : {};
      const response = await api.get("/disponibilite/teacher", { params });
      return response.data;
    },

    create: async (data) => {
      const response = await api.post("/disponibilite", data);
      return response.data;
    },

    update: async (id, data) => {
      const response = await api.put(`/disponibilite/${id}`, data);
      return response.data;
    },

    delete: async (id) => {
      await api.delete(`/disponibilite/${id}`);
    },
  },

  // Messages API
  messages: {
    getMyMessages: async (filters = {}) => {
      const params = { ...filters };
      const response = await api.get("/messages/teacher", { params });
      return response.data;
    },

    getById: async (id) => {
      const response = await api.get(`/messages/${id}`);
      return response.data;
    },

    create: async (data) => {
      const response = await api.post("/messages", data);
      return response.data;
    },

    createCancellation: async (data) => {
      const response = await api.post("/messages/cancel-course", {
        edtId: data.numEd,
        reason: data.motif,
      });
      return response.data;
    },

    reply: async (id, content) => {
      const response = await api.post(`/messages/${id}/reply`, { contenu: content });
      return response.data;
    },

    markAsRead: async (id) => {
      await api.put(`/messages/${id}/read`);
    },
  },

  // Cancellations API (using messages endpoints)
  cancellations: {
    getMyRequests: async () => {
      const response = await api.get("/messages/teacher");
      const cancellations = (response.data || []).filter(m => m.type === "cancellation");
      return cancellations.map(c => ({
        idDemande: c.idMessage,
        numEd: c.numEd || "",
        motif: c.sujet,
        dateDemande: c.dateCreation,
        status: c.statusMes === "processed" ? "Approuvée" : c.statusMes === "replied" ? "Rejetée" : "En attente",
        dateReponse: c.dateReponse,
        raisonRejet: c.contenuReponse,
        idEns: c.expediteurId || "",
      }));
    },

    create: async (data) => {
      const msg = await teacherApi.messages.createCancellation(data);
      return {
        idDemande: msg.idMessage,
        numEd: data.numEd,
        motif: data.motif,
        dateDemande: data.dateDemande,
        status: "En attente",
      };
    },

    update: async (id, data) => {
      throw new Error("Not implemented");
    },

    delete: async (id) => {
      await api.delete(`/messages/${id}`);
    },
  },

  // Notifications API
  notifications: {
    getMyNotifications: async (filters = {}) => {
      const params = { ...filters };
      const response = await api.get("/notifications", { params });
      return response.data;
    },

    getUnreadCount: async () => {
      const response = await api.get("/notifications/unread-count");
      return response.data;
    },

    markAsRead: async (id) => {
      await api.put(`/notifications/${id}/read`);
    },

    markAllAsRead: async () => {
      await api.put("/notifications/read-all");
    },

    delete: async (id) => {
      await api.delete(`/notifications/${id}`);
    },
  },

  // Announcements API
  announcements: {
    getMyAnnouncements: async (filters = {}) => {
      const params = { ...filters };
      const response = await api.get("/publication/published", { params });
      return response.data;
    },

    getById: async (id) => {
      const response = await api.get(`/publication/${id}`);
      return response.data;
    },

    markAsRead: async (id) => {
      // Not implemented in backend for announcements
    },
  },
};

export default teacherApi;