import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Shield, AlertCircle, ChevronLeft, Key, CheckCircle } from "lucide-react";
import api from "../../hooks/api";
import { cn } from "../../lib/utils";

export default function ActivateVerifyOtp() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const teacherData = localStorage.getItem("activation_teacher");
  const teacher = teacherData ? JSON.parse(teacherData) : null;

  if (!teacher) {
    navigate("/activate");
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await api.post("/teacher-auth/verify-otp", {
        Matricule: teacher.matricule,
        Code: code,
      });
      if (response.data.success) {
        navigate("/activate/password");
      } else {
        setError(response.data.message || "Code OTP invalide.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la vérification. Veuillez réessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/activate/otp");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="relative flex items-center">
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 font-semibold text-sm">1</div>
                <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-16 h-0.5 bg-slate-200" />
              </div>
              <div className="relative flex items-center ml-4">
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 font-semibold text-sm">2</div>
                <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-16 h-0.5 bg-primary-500" />
              </div>
              <div className="relative flex items-center ml-4">
                <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-semibold text-sm">3</div>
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
              <h2 className="text-xl font-semibold text-slate-900">Étape 3 : Vérification du code</h2>
              <p className="text-sm text-slate-500">Saisissez le code à 6 chiffres reçu par email</p>
            </div>
          </div>

          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-emerald-800">Code OTP envoyé</p>
              <p className="text-sm text-emerald-700">Vérifiez votre email : {teacher.email}</p>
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
              <label htmlFor="code" className="label">Code OTP à 6 chiffres</label>
              <div className="relative">
                <input
                  id="code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  autoComplete="one-time-code"
                  placeholder="000000"
                  className="input text-center text-2xl tracking-widest font-mono"
                  disabled={isLoading}
                  maxLength={6}
                  inputMode="numeric"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || code.length !== 6}
              className="btn-primary w-full py-3"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Vérification en cours...
                </>
              ) : (
                "Vérifier le code"
              )}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button onClick={() => navigate("/activate/otp")} className="text-primary-600 hover:text-primary-700 font-medium text-sm">
              ← Renvoyer un nouveau code
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">© 2024 SchedConnect - Institut de Formation Technique</p>
      </div>
    </div>
  );
}