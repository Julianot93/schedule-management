import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "/api",
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";

    // Les erreurs 401 sont gérées par AuthContext
    // et les composants de protection des routes.
    if (status === 401) {
      console.warn("Session non autorisée :", url);
    }

    return Promise.reject(error);
  },
);

export default api;
