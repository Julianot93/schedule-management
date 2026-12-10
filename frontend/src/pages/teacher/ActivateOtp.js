import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Shield, AlertCircle, ChevronLeft, Mail, Clock } from "lucide-react";
import api from "../../hooks/api";
import { cn } from "../../lib/utils";

export default function ActivateOtp() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    const teacherData = localStorage.getItem("activation_teacher");
    if (!teacherData) {
      navigate("/activate");
      return;
    }
    const teacher = JSON.parse(teacherData);
    setEmail(teacher.email);
  }, [navigate]);

  const handleSendOtp = async () => {
    const teacherData = localStorage.getItem("activation_teacher");
    if (!teacherData) {
      navigate("/activate");
      return;
    }
    const teacher = JSON.parse(teacherData);

    setError("");
    setSuccessMessage("");
    setIsLoading(true);

    try {
      const response = await api.post("/teacher-auth/send-otp", {
        Matricule: teacher.matricule,
        Email: teacher.email,
      });
      if (response.data.success) {
        setSuccessMessage("Code OTP envoyé par email. Vérifiez votre boîte de réception.");
        setCountdown(120);
      } else {
        setError(response.data.message || "Erreur lors de l'envoi du code.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi. Veuillez réessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    const teacherData = localStorage.getItem("activation_teacher");
    if (!teacherData) return;
    const teacher = JSON.parse(teacherData);

    setError("");
    setSuccessMessage("");
    setIsResending(true);

    try {
      const response = await api.post("/teacher-auth/send-otp", {
        Matricule: teacher.matricule,
        Email: teacher.email,
      });
      if (response.data.success) {
        setSuccessMessage("Nouveau code OTP envoyé par email.");
        setCountdown(120);
      } else {
        setError(response.data.message || "Erreur lors de l'envoi du code.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi. Veuillez réessayer.");
    } finally {
      setIsResending(false);
    }
  };

  useEffect(() => {
    if (countdown > 0) {
      const timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [countdown]);

  const handleBack = () => {
    navigate("/activate");
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="relative flex items-center">
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 font-semibold text-sm">1</div>
                <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-16 h-0.5 bg-primary-500" />
              </div>
              <div className="relative flex items-center ml-4">
                <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-semibold text-sm">2</div>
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
              <h2 className="text-xl font-semibold text-slate-900">Étape 2 : Code OTP</h2>
              <p className="text-sm text-slate-500">Un code à usage unique a été envoyé à votre email</p>
            </div>
          </div>

          <div className="mb-6 p-4 bg-slate-50 rounded-lg flex items-center gap-3">
            <Mail className="w-5 h-5 text-primary-500 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-slate-900">Email de réception</p>
              <p className="text-sm text-slate-500">{email}</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              <span>{successMessage}</span>
            </div>
          )}

          <div className="space-y-4">
            <button
              onClick={handleSendOtp}
              disabled={isLoading || countdown > 0}
              className="btn-primary w-full py-3"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Envoi en cours...
                </>
              ) : countdown > 0 ? (
                <>
                  <Clock className="w-5 h-5" />
                  Renvoyer dans {formatTime(countdown)}
                </>
              ) : (
                "Envoyer le code OTP"
              )}
            </button>

            <button
              onClick={handleResendOtp}
              disabled={isResending || countdown > 0}
              className="btn-secondary w-full py-3"
            >
              {isResending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Renvoi...
                </>
              ) : countdown > 0 ? (
                <>
                  <Clock className="w-5 h-5" />
                  Attendez {formatTime(countdown)}
                </>
              ) : (
                "Renvoyer le code"
              )}
            </button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              <Clock className="w-4 h-4 inline mr-1" />
              Le code expire dans 5 minutes. Ne le partagez avec personne.
            </p>
          </div>

          <div className="mt-4 text-center">
            <button onClick={() => navigate("/activate/verify-otp")} className="text-primary-600 hover:text-primary-700 font-medium text-sm">
              J'ai reçu le code, vérifier →
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">© 2024 SchedConnect - Institut de Formation Technique</p>
      </div>
    </div>
  );
}