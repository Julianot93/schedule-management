import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Shield, AlertCircle, ChevronLeft } from "lucide-react";
import api from "../../hooks/api";
import { cn } from "../../lib/utils";

export default function ActivateIdentity() {
  const navigate = useNavigate();
  const [matricule, setMatricule] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await api.post("/teacher-auth/check-identity", {
        Matricule: matricule,
        Email: email,
      });
      if (response.data.success && response.data.teacher) {
        localStorage.setItem("activation_teacher", JSON.stringify(response.data.teacher));
        navigate("/activate/otp");
      } else {
        setError(response.data.message || "Aucun enseignant ne correspond à ces informations.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la vérification. Veuillez réessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="relative flex items-center">
                <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-semibold text-sm">1</div>
                <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-16 h-0.5 bg-primary-500" />
              </div>
              <div className="relative flex items-center ml-4">
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 font-semibold text-sm">2</div>
                <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-16 h-0.5 bg-slate-200" />
              </div>
              <div className="relative flex items-center ml-4">
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 font-semibold text-sm">3</div>
                <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-16 h-0.5 bg-slate-200" />
              </div>
              <div className="relative flex items-center ml-4">
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 font-semibold text-sm">4</div>
              </div>
            </div>
          </div>
          <div className="flex justify-between mt-2 text-xs text-slate-500 md:hidden">
            <span>Identité</span>
            <span>Code OTP</span>
            <span>Vérification</span>
            <span>Mot de passe</span>
          </div>
        </div>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-500 mx-auto mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">SchedConnect</h1>
          <p className="text-slate-500 mt-1">Activation de compte enseignant</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-6">
            <button onClick={handleBack} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Étape 1 : Vérification d'identité</h2>
              <p className="text-sm text-slate-500">Saisissez votre matricule et email professionnel</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="matricule" className="label">Matricule enseignant</label>
              <input
                id="matricule"
                type="text"
                value={matricule}
                onChange={(e) => setMatricule(e.target.value.toUpperCase())}
                required
                autoComplete="off"
                placeholder="EX: ENS-2024-001"
                className="input"
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="email" className="label">Adresse email professionnelle</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="enseignant@ift.mg"
                className="input"
                disabled={isLoading}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full py-3"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Vérification en cours...
                </>
              ) : (
                "Continuer"
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Déjà un compte ?{" "}
              <button onClick={() => navigate("/login")} className="text-primary-600 hover:text-primary-700 font-medium">
                Se connecter
              </button>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">© 2024 SchedConnect - Institut de Formation Technique</p>
      </div>
    </div>
  );
}