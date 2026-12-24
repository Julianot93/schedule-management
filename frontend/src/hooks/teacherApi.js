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
      const response = await api.post("/disponibilite/teacher", data);
      return response.data;
    },

    update: async (id, data) => {
      const response = await api.put(`/disponibilite/teacher/${id}`, data);
      return response.data;
    },

    delete: async (id) => {
      await api.delete(`/disponibilite/teacher/${id}`);
    },
  },

  // Messages API
  messages: {
    getMyMessages: async () => {
      const response = await api.get("/messages/me");
      return response.data;
    },

    getPeers: async () => {
      const response = await api.get("/messages/peers");
      return response.data;
    },

    sendMessage: async (destinataireId, texte, type = "general") => {
      const response = await api.post("/messages", { destinataireId, texte, type });
      return response.data;
    },

    markAsRead: async (id) => {
      const response = await api.put(`/messages/${id}/read`);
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
  },

  // Cancellations API (using messages endpoints)
  cancellations: {
    getMyRequests: async () => {
      const response = await api.get("/messages/me");
      const cancellations = (response.data || []).filter(m => m.type === "cancellation");
      return cancellations.map(c => ({
        idDemande: c.idMes,
        numEd: c.edtId || "",
        motif: c.reason || c.texte,
        dateDemande: c.dateMes,
        status: c.statusMes === "processed" ? "Approuvée" : "En attente",
        dateReponse: null,
        raisonRejet: "",
        idEns: c.expediteurId || "",
      }));
    },

    create: async (data) => {
      const msg = await teacherApi.messages.createCancellation(data);
      return {
        idDemande: msg.idMes,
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
      const response = await api.get("/annonce/published", { params });
      return response.data;
    },

    getById: async (id) => {
      const response = await api.get(`/annonce/${id}`);
      return response.data;
    },

    markAsRead: async (id) => {
      const response = await api.post(`/annonce/${id}/view`);
      return response.data;
    },
  },
};

export default teacherApi;