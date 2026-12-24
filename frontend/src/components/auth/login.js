import { Link } from "react-router-dom";
import Office from "../../assets/espace-de-travail.png";
import { useEffect, useRef, useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";

const MIN_LOADING_MS = 600;

const Login = () => {
  const { login } = useAuth();
  // Espace demandé par l'utilisateur (onglet choisi), et non son rôle réel :
  // le rôle réel est déterminé par le backend et récupéré via AuthContext.
  const [selectedSpace, setSelectedSpace] = useState("admin");
  const [showPassword, setShowPassword] = useState(false);

  const [user, setUser] = useState({
    email: "",
    mdp: "",
  });

  const [loading, setLoading] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    document.title = "Connexion - SchedConnect";

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const waitMinDuration = (startTime) => {
    const elapsed = Date.now() - startTime;
    const remaining = Math.max(0, MIN_LOADING_MS - elapsed);

    if (remaining === 0) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      timeoutRef.current = setTimeout(resolve, remaining);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    const startTime = Date.now();

    try {
      const result = await login(user, selectedSpace);
      await waitMinDuration(startTime);

      console.log("Login result:", selectedSpace); // Log the result for debugging

      if (result.success) {
        // toast.success("Connexion réussie", {
        //   description: "Bienvenue sur SchedConnect !",
        // });
        // PublicRoute will handle redirect based on actual role from backend
      } else {
        toast.error("Connexion impossible", {
          description: result.message || "Veuillez vérifier vos identifiants.",
        });
      }
    } catch (err) {
      await waitMinDuration(startTime);

      const message =
        err.response?.data?.message ||
        (typeof err.response?.data === "string" ? err.response.data : null) ||
        "Identifiants incorrects ou erreur serveur.";

      toast.error("Échec de connexion", {
        description: message,
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setUser((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 py-8 bg-[#f5f7fc] font-sans">
      <div className="flex w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-xl border border-[#e2e8f0]">
        {/* Panneau gauche : Formulaire */}
        <div className="flex w-full md:w-1/2 items-center justify-center p-8 sm:p-11">
          <div className="w-full max-w-md">
            <div className="flex flex-col items-center mb-8 text-center">
              <img
                src="/logo.png"
                alt="SchedConnect"
                className="w-20 h-20 mb-3 object-contain"
              />

              <span className="font-extrabold text-3xl tracking-tight text-[#19256c]">
                Sched<span className="text-[#dea400]">Connect</span>
              </span>

              <p className="text-sm text-[#64748b] mt-1.5">
                Connectez-vous pour accéder à votre espace
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Sélecteur de rôle */}
              <div>
                <label className="block mb-2 text-xs font-bold uppercase tracking-wider text-[#19256c]">
                  Type d'accès
                </label>

                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#f5f7fc] border border-[#e2e8f0] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSelectedSpace("admin")}
                    disabled={loading}
                    aria-pressed={selectedSpace === "admin"}
                    className={`py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                      selectedSpace === "admin"
                        ? "bg-[#19256c] text-white shadow-sm"
                        : "text-[#64748b] hover:text-[#19256c] hover:bg-white/70"
                    }`}
                  >
                    Administration
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSpace("teacher")}
                    disabled={loading}
                    aria-pressed={selectedSpace === "teacher"}
                    className={`py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                      selectedSpace === "teacher"
                        ? "bg-[#19256c] text-white shadow-sm"
                        : "text-[#64748b] hover:text-[#19256c] hover:bg-white/70"
                    }`}
                  >
                    Enseignant
                  </button>
                </div>

                <p className="text-xs text-[#64748b] mt-2">
                  {selectedSpace === "admin"
                    ? "Accès réservé aux administrateurs et responsables de l'établissement."
                    : "Accès réservé aux enseignants enregistrés dans SchedConnect."}
                </p>
              </div>

              {/* Champ Email */}
              <div>
                <label
                  htmlFor="login-email"
                  className="block mb-1.5 text-xs font-bold uppercase tracking-wider text-[#19256c]"
                >
                  Email
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none text-[#64748b]">
                    <Mail className="w-4 h-4" />
                  </div>

                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    value={user.email}
                    onChange={handleChange}
                    required
                    disabled={loading}
                    autoComplete="username"
                    placeholder="exemple@gmail.com"
                    className="bg-[#f5f7fc] border border-[#e2e8f0] text-[#19256c] placeholder:text-[#94a3b8] text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19256c]/15 focus:border-[#19256c] focus:bg-white block w-full ps-10 p-3 transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Champ Mot de passe */}
              <div>
                <label
                  htmlFor="login-password"
                  className="block mb-1.5 text-xs font-bold uppercase tracking-wider text-[#19256c]"
                >
                  Mot de passe
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none text-[#64748b]">
                    <Lock className="w-4 h-4" />
                  </div>

                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    name="mdp"
                    value={user.mdp}
                    onChange={handleChange}
                    required
                    disabled={loading}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="bg-[#f5f7fc] border border-[#e2e8f0] text-[#19256c] placeholder:text-[#94a3b8] text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19256c]/15 focus:border-[#19256c] focus:bg-white block w-full ps-10 pe-10 p-3 transition-all disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={loading}
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    className="absolute inset-y-0 end-0 flex items-center pe-3.5 text-[#64748b] hover:text-[#19256c] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Liens d'aide */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                <Link
                  to="/forgotPassword"
                  className="font-semibold text-[#19256c] hover:underline"
                >
                  Mot de passe oublié ?
                </Link>

                <span className="text-[#64748b]">
                  Premier accès ?{" "}
                  <Link
                    to="/forgotPassword?type=first-login&role=teacher"
                    className="font-bold text-[#dea400] hover:underline"
                  >
                    Activer mon compte
                  </Link>
                </span>
              </div>

              {/* Bouton de connexion */}
              <button
                disabled={loading}
                type="submit"
                style={{ backgroundColor: "#19256c", color: "#ffffff" }}
                className="w-full mt-3 font-semibold hover:opacity-95 rounded-xl text-sm py-3 text-center shadow-md shadow-[#19256c]/20 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Connexion...</span>
                  </div>
                ) : (
                  <span>Se connecter</span>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Panneau droit : Visuel & Présentation */}
        <div className="hidden md:flex w-1/2 relative justify-center items-center p-12 overflow-hidden bg-[#19256c]">
          <div className="w-72 h-72 rounded-full bg-[#dea400]/10 blur-3xl absolute -top-16 -right-16 pointer-events-none" />
          <div className="w-64 h-64 rounded-full bg-indigo-400/10 blur-3xl absolute -bottom-16 -left-16 pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center text-center">
            <img
              src={Office}
              alt="Espace de travail"
              className="w-64 h-64 object-contain drop-shadow-xl mb-6 transition-transform duration-300 hover:scale-[1.02]"
            />

            <span className="bg-[#dea400]/15 text-[#dea400] border border-[#dea400]/30 text-[11px] font-bold uppercase tracking-widest px-3.5 py-1 rounded-full mb-3">
              {selectedSpace === "admin" ? "Espace établissement" : "Espace enseignant"}
            </span>

            <h3 className="text-white font-bold text-xl tracking-tight">
              {selectedSpace === "admin"
                ? "Gérez vos plannings avec aisance"
                : "Organisez votre activité pédagogique"}
            </h3>

            <p className="text-indigo-100/80 text-xs mt-2.5 max-w-xs leading-relaxed">
              {selectedSpace === "admin"
                ? "Optimisez l'organisation de vos cours, salles et enseignants en toute simplicité."
                : "Consultez vos cours, gérez vos disponibilités et communiquez avec l'administration depuis votre espace personnel."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
