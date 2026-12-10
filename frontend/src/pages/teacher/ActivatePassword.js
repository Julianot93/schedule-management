import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Shield, AlertCircle, ChevronLeft, Eye, EyeOff, CheckCircle, Key } from "lucide-react";
import api from "../../hooks/api";
import { cn } from "../../lib/utils";

export default function ActivatePassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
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

    if (password !== passwordConfirmation) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (!(hasUpper && hasLower && hasNumber)) {
      setError("Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.post("/teacher-auth/activate", {
        Matricule: teacher.matricule,
        Code: "",
        Password: password,
        PasswordConfirmation: passwordConfirmation,
        Client: "web",
      });

      if (response.data.success) {
        localStorage.removeItem("activation_teacher");
        if (response.data.auth) {
          localStorage.setItem("teacher_token", response.data.auth.token);
          localStorage.setItem("teacher_user", JSON.stringify({
            id: teacher.id,
            email: response.data.auth.user.email,
            nom: teacher.nom,
            prenom: teacher.prenom,
            role: response.data.auth.user.role,
          }));
        }
        navigate("/teacher/dashboard");
      } else {
        setError(response.data.message || "Erreur lors de l'activation.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'activation. Veuillez réessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/activate/verify-otp");
  };

  const getPasswordStrength = (pwd) => {
    let strength = 0;
    if (pwd.length >= 8) strength++;
    if (/[A-Z]/.test(pwd)) strength++;
    if (/[a-z]/.test(pwd)) strength++;
    if (/\d/.test(pwd)) strength++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) strength++;
    return Math.min(strength, 4);
  };

  const getPasswordStrengthLabel = (pwd) => {
    const strength = getPasswordStrength(pwd);
    switch (strength) {
      case 0: return "Très faible";
      case 1: return "Faible";
      case 2: return "Moyen";
      case 3: return "Fort";
      case 4: return "Très fort";
      default: return "Très faible";
    }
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
                <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-16 h-0.5 bg-slate-200" />
              </div>
              <div className="relative flex items-center ml-4">
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 font-semibold text-sm">3</div>
                <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-16 h-0.5 bg-slate-200" />
              </div>
              <div className="relative flex items-center ml-4">
                <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-semibold text-sm">4</div>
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
              <h2 className="text-xl font-semibold text-slate-900">Étape 4 : Définir votre mot de passe</h2>
              <p className="text-sm text-slate-500">Créez un mot de passe sécurisé pour votre compte</p>
            </div>
          </div>

          <div className="mb-6 p-4 bg-slate-50 rounded-lg flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-lg">
              {teacher.prenom?.charAt(0)}{teacher.nom?.charAt(0)}
            </div>
            <div>
              <p className="font-medium text-slate-900">{teacher.prenom} {teacher.nom}</p>
              <p className="text-sm text-slate-500">{teacher.grade} • {teacher.matricule}</p>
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
              <label htmlFor="password" className="label">Mot de passe</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="input pr-10"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1">Min. 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre</p>
            </div>

            <div>
              <label htmlFor="passwordConfirmation" className="label">Confirmation du mot de passe</label>
              <div className="relative">
                <input
                  id="passwordConfirmation"
                  type={showConfirmation ? "text" : "password"}
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="input pr-10"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmation(!showConfirmation)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showConfirmation ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  {showConfirmation ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {password.length > 0 && (
              <div className="space-y-1">
                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary-500 transition-all duration-300 rounded-full"
                    style={{ width: `${getPasswordStrength(password) * 25}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Force du mot de passe : {getPasswordStrengthLabel(password)}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || password.length < 8 || password !== passwordConfirmation}
              className="btn-primary w-full py-3"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Activation en cours...
                </>
              ) : (
                "Activer mon compte"
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Votre compte sera activé et vous serez connecté automatiquement.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">© 2024 SchedConnect - Institut de Formation Technique</p>
      </div>
    </div>
  );
}