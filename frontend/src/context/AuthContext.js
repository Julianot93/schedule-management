import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import api from "../hooks/api";

const AuthContext = createContext(undefined);

const ROLE_MAP = {
  Admin: "admin",
  Responsable: "secretary",
  Responsable_planning: "secretary",
  Enseignant: "teacher",
};

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    role: null,
  });

  // Identifie la dernière requête de vérification du profil.
  const requestIdRef = useRef(0);

  const refreshUser = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      const response = await api.get("/user/profile");
      const user = response.data;

      if (!user) {
        throw new Error("Profil utilisateur introuvable");
      }

      const role = ROLE_MAP[user.userRole] || null;

      // Ignore les anciennes réponses API.
      if (requestId !== requestIdRef.current) {
        return { success: false, stale: true };
      }

      setState({
        user,
        isAuthenticated: true,
        isLoading: false,
        role,
      });

      return {
        success: true,
        user,
        role,
      };
    } catch (error) {
      if (requestId === requestIdRef.current) {
        setState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          role: null,
        });
      }

      return {
        success: false,
        message:
          error.response?.data?.message ||
          error.message ||
          "Impossible de récupérer le profil",
      };
    }
  }, []);

  // Vérification initiale de la session.
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // selectedSpace = espace demandé dans le formulaire ("admin" | "teacher"),
  // jamais le rôle réel : celui-ci est déterminé par le backend (base de
  // données) et récupéré ensuite via refreshUser() / /user/profile.
  const login = async (credentials, selectedSpace) => {
    const resetState = () =>
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        role: null,
      });

    const fail = (message) => {
      // Aucune session frontend incohérente après un refus du backend.
      resetState();
      return { success: false, message };
    };

    try {
      const response = await api.post("/user/login", {
        email: credentials.email,
        mdp: credentials.mdp,
        client: "web",
        space: selectedSpace,
      });

      if (!response.data) {
        return fail("Identifiants incorrects");
      }

      // Récupérer le véritable rôle depuis le backend.
      const profile = await refreshUser();

      if (!profile.success) {
        return fail(
          profile.message ||
            "Connexion réussie, mais impossible de récupérer le profil."
        );
      }

      if (!profile.role) {
        return fail(
          `Rôle utilisateur non reconnu : ${
            profile.user?.userRole || "inconnu"
          }`
        );
      }

      // Défense en profondeur : le backend refuse déjà (403) avant d'émettre
      // le cookie si le rôle réel ne correspond pas à l'espace demandé.
      // Si un cookie de session préexistant a néanmoins permis de récupérer
      // un profil incohérent, on le ferme et on refuse la connexion.
      const allowedRoles =
        selectedSpace === "admin"
          ? ["admin", "secretary"]
          : selectedSpace === "teacher"
            ? ["teacher"]
            : null;

      if (allowedRoles && !allowedRoles.includes(profile.role)) {
        try {
          await api.post("/user/logout");
        } catch {
          // La réinitialisation de l'état local suffit à fermer la session.
        }
        return fail(
          selectedSpace === "admin"
            ? "Votre compte ne possède pas les autorisations nécessaires pour accéder à l'espace Administration."
            : "Votre compte ne possède pas les autorisations nécessaires pour accéder à l'espace Enseignant."
        );
      }

      return {
        success: true,
        user: profile.user,
        role: profile.role,
      };
    } catch (error) {
      return fail(
        error.response?.data?.message ||
          (typeof error.response?.data === "string"
            ? error.response.data
            : null) ||
          "Erreur de connexion"
      );
    }
  };

  const logout = async () => {
    // Invalider les éventuelles requêtes de profil en cours
    requestIdRef.current++;

    try {
      await api.post("/user/logout");
    } catch (error) {
      console.error(
        "Erreur lors de la déconnexion :",
        error.response?.data || error.message,
      );
    } finally {
      // Réinitialiser l'état local, même si l'API échoue
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        role: null,
      });

      window.location.replace("/login");
    }
  };

  const value = {
    ...state,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
