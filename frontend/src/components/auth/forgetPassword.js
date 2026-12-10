import { useState, useEffect, useRef, useCallback } from "react";
import Swal from "sweetalert2";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../hooks/api";
import Office from "../../assets/espace-de-travail.png";
import {
  Mail,
  Lock,
  ArrowLeft,
  Info,
  ShieldCheck,
  Eye,
  EyeOff,
  RotateCw,
  CheckCircle2,
  User,
} from "lucide-react";

const swalTheme = {
  backdrop: "rgba(25, 37, 108, 0.35)",
  confirmButtonColor: "#19256c",
};

const CODE_LENGTH = 6;

export default function ForgotPassword() {
  const [form, setForm] = useState({
    email: "",
    matricule: "",
    code: "",
    token: "",
    password: "",
    confirmPassword: "",
  });
  const [digits, setDigits] = useState(Array(CODE_LENGTH).fill(""));
  const [step, setStep] = useState("email");
  const [loading, setLoading] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [codeValid, setCodeValid] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(45);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  const [isTeacherActivation, setIsTeacherActivation] = useState(false);

  const inputsRef = useRef([]);
  const lastAttemptedCodeRef = useRef("");
  const transitionTimeoutRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const type = params.get("type");
    const role = params.get("role");
    const firstLogin = type === "first-login";
    const teacherActivation = role === "teacher" || type === "teacher-activation";
    setIsFirstLogin(firstLogin);
    setIsTeacherActivation(teacherActivation);
    document.title = teacherActivation
      ? "Activation enseignant - SchedConnect"
      : firstLogin
      ? "Activation de compte - SchedConnect"
      : "Réinitialisation - SchedConnect";
  }, [location]);

  useEffect(() => {
    if (step !== "code" || cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, cooldown]);

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
      }
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetAllToEmail = () => {
    if (transitionTimeoutRef.current) {
      clearTimeout(transitionTimeoutRef.current);
    }
    lastAttemptedCodeRef.current = "";
    setCodeValid(false);
    setStep("email");
    setDigits(Array(CODE_LENGTH).fill(""));
    setForm({
      email: "",
      matricule: "",
      code: "",
      token: "",
      password: "",
      confirmPassword: "",
    });
  };

  // --- ÉTAPE 1 : Envoi du code par email ---
  const handleSendCode = async (e) => {
    e.preventDefault();

    if (!form.email) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Veuillez saisir votre email !",
      });
      return;
    }

    if (isTeacherActivation && !form.matricule) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Veuillez saisir votre matricule !",
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Veuillez saisir un email valide !",
      });
      return;
    }

    setLoading(true);
    try {
      let response;
      if (isTeacherActivation) {
        response = await api.post("/teacher-auth/check-identity", {
          Matricule: form.matricule.toUpperCase(),
          Email: form.email,
        });
        if (response.data.success) {
          response = await api.post("/teacher-auth/send-otp", {
            Matricule: form.matricule.toUpperCase(),
            Email: form.email,
          });
        }
      } else {
        response = await api.post("user/auth/send-code", {
          email: form.email,
        });
      }

      if (response.data.success) {
        lastAttemptedCodeRef.current = "";
        setCodeValid(false);
        setDigits(Array(CODE_LENGTH).fill(""));
        setForm((prev) => ({ ...prev, code: "", token: "" }));
        setCooldown(45);
        setStep("code");
      } else {
        Swal.fire({
          ...swalTheme,
          icon: "error",
          title: isTeacherActivation ? "Enseignant non trouvé" : "Email non trouvé",
          text:
            response.data.message ||
            (isTeacherActivation
              ? "Aucun enseignant ne correspond à ces informations."
              : "Cet email n'existe pas dans notre système."),
        });
      }
    } catch (error) {
      let errorMessage = "Erreur lors de l'envoi du code.";
      if (error.response?.status === 404) {
        errorMessage = isTeacherActivation
          ? "Aucun enseignant ne correspond à ces informations."
          : "Cet email n'existe pas dans notre système.";
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (cooldown > 0 || loading || verifyingCode || resending) return;
    setResending(true);
    try {
      let response;
      if (isTeacherActivation) {
        response = await api.post("/teacher-auth/send-otp", {
          Matricule: form.matricule.toUpperCase(),
          Email: form.email,
        });
      } else {
        response = await api.post("user/auth/send-code", {
          email: form.email,
        });
      }
      if (response.data.success) {
        lastAttemptedCodeRef.current = "";
        setCodeValid(false);
        setDigits(Array(CODE_LENGTH).fill(""));
        setForm((prev) => ({ ...prev, code: "", token: "" }));
        setCooldown(45);
        inputsRef.current[0]?.focus();
        Swal.fire({
          ...swalTheme,
          icon: "success",
          title: "Code renvoyé",
          text: "Un nouveau code a été envoyé à votre adresse email.",
        });
      } else {
        Swal.fire({
          ...swalTheme,
          icon: "error",
          title: "Erreur",
          text: response.data.message || "Impossible de renvoyer le code.",
        });
      }
    } catch (error) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: error.response?.data?.message || "Erreur lors du renvoi du code.",
      });
    } finally {
      setResending(false);
    }
  };

  // --- ÉTAPE 2 : Vérification du code ---
  const verifyCodeValue = useCallback(
    async (codeToVerify) => {
      if (!codeToVerify || codeToVerify.length !== CODE_LENGTH) {
        Swal.fire({
          ...swalTheme,
          icon: "error",
          title: "Code incomplet",
          text: "Le code doit contenir 6 chiffres.",
        });
        return;
      }

      setVerifyingCode(true);
      setCodeValid(false);
      try {
        let response;
        if (isTeacherActivation) {
          response = await api.post("/teacher-auth/verify-otp", {
            Matricule: form.matricule.toUpperCase(),
            Code: codeToVerify,
          });
        } else {
          response = await api.post("user/auth/verify-code", {
            email: form.email,
            code: codeToVerify,
            verifyOnly: true,
          });
        }

        if (response.data.success) {
          const returnedToken =
            response.data.activationToken || response.data.token || "";

          setCodeValid(true);
          setForm((prev) => ({
            ...prev,
            code: codeToVerify,
            token: returnedToken,
            password: "",
            confirmPassword: "",
          }));

          if (transitionTimeoutRef.current) {
            clearTimeout(transitionTimeoutRef.current);
          }
          transitionTimeoutRef.current = setTimeout(() => {
            setStep("password");
          }, 550);
        } else {
          setCodeValid(false);
          Swal.fire({
            ...swalTheme,
            icon: "error",
            title: "Code invalide",
            text:
              response.data.message ||
              "Code de vérification invalide ou expiré.",
          });
        }
      } catch (error) {
        setCodeValid(false);
        let errorMessage = "Code de vérification invalide ou expiré.";
        if (error.response?.data?.message)
          errorMessage = error.response.data.message;
        Swal.fire({
          ...swalTheme,
          icon: "error",
          title: "Erreur",
          text: errorMessage,
        });
      } finally {
        setVerifyingCode(false);
      }
    },
    [form.email, form.matricule, isTeacherActivation],
  );

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    const code = digits.join("");
    lastAttemptedCodeRef.current = code;
    await verifyCodeValue(code);
  };

  useEffect(() => {
    if (step !== "code" || codeValid || verifyingCode || resending) return;
    const joined = digits.join("");
    if (joined.length === CODE_LENGTH && lastAttemptedCodeRef.current !== joined) {
      lastAttemptedCodeRef.current = joined;
      verifyCodeValue(joined);
    }
  }, [digits, step, codeValid, verifyingCode, resending, verifyCodeValue]);

  const updateDigitsAndCode = (nextDigits) => {
    if (codeValid) setCodeValid(false);
    const joined = nextDigits.join("");
    if (joined.length < CODE_LENGTH) {
      lastAttemptedCodeRef.current = "";
    }
    setDigits(nextDigits);
    setForm((prev) => ({ ...prev, code: joined }));
  };

  const handleDigitChange = (index, value) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      updateDigitsAndCode(next);
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, CODE_LENGTH).split("");
      const next = Array(CODE_LENGTH).fill("");
      pasted.forEach((char, idx) => {
        next[idx] = char;
      });
      updateDigitsAndCode(next);
      const focusIdx = Math.min(pasted.length, CODE_LENGTH - 1);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    updateDigitsAndCode(next);

    if (index < CODE_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  // --- ÉTAPE 3 : Soumission du mot de passe ---
  const handleSubmitPassword = async (e) => {
    e.preventDefault();

    if (!form.password || form.password.length < 6) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Le mot de passe doit contenir au moins 6 caractères !",
      });
      return;
    }

    if (form.password !== form.confirmPassword) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Les mots de passe ne correspondent pas !",
      });
      return;
    }

    if (!form.token && !isTeacherActivation) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Session expirée. Veuillez recommencer depuis le début.",
      });
      setStep("email");
      return;
    }

    setLoading(true);
    try {
      let response;
      if (isTeacherActivation) {
        response = await api.post("/teacher-auth/activate", {
          Matricule: form.matricule.toUpperCase(),
          Code: form.code,
          Password: form.password,
          PasswordConfirmation: form.confirmPassword,
          Client: "web",
        });
      } else {
        response = await api.post("user/auth/verify-code", {
          email: form.email,
          code: form.code,
          password: form.password,
          passwordConfirmation: form.confirmPassword,
          activationToken: form.token,
        });
      }

      if (response.data.success) {
        Swal.fire({
          ...swalTheme,
          icon: "success",
          title: isFirstLogin || isTeacherActivation ? "Compte activé !" : "Mot de passe mis à jour",
          text: isFirstLogin || isTeacherActivation
            ? "Votre mot de passe a été défini et votre compte est activé. Vous pouvez maintenant vous connecter."
            : "Votre mot de passe a été modifié avec succès !",
        }).then(() => {
          window.location.href = "/login";
        });
      } else {
        Swal.fire({
          ...swalTheme,
          icon: "error",
          title: "Erreur",
          text:
            response.data.message || "Impossible de modifier le mot de passe.",
        });
      }
    } catch (error) {
      let errorMessage = "Erreur lors de la modification du mot de passe.";
      if (error.response?.data?.message)
        errorMessage = error.response.data.message;

      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = isTeacherActivation
    ? "Activation compte enseignant"
    : isFirstLogin
    ? "Activation de compte"
    : "Réinitialisation du mot de passe";

  const pageSubtitle = isTeacherActivation
    ? "Saisissez votre matricule et email pour activer votre accès enseignant"
    : isFirstLogin
    ? "Saisissez l'email fourni par votre administrateur. Un code de vérification vous sera envoyé pour activer votre accès."
    : "Saisissez votre email enregistré pour vérifier votre compte et définir un nouveau mot de passe.";

  const inputStyle = {
    backgroundColor: "#f5f7fc",
    borderColor: "#e2e8f0",
    color: "#19256c",
  };

  const inputClass =
    "border text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19256c]/15 focus:border-[#19256c] focus:bg-white block w-full ps-10 p-3 transition-all";

  const isCodeBusy = verifyingCode || resending || codeValid;

  return (
    <div
      style={{ backgroundColor: "#f5f7fc" }}
      className="flex items-center justify-center min-h-screen px-4 py-8 font-sans"
    >
      <div
        style={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0" }}
        className="flex w-full max-w-4xl rounded-3xl overflow-hidden shadow-xl border"
      >
        {/* Formulaire GAUCHE */}
        <div className="flex w-full md:w-1/2 items-center justify-center p-8 sm:p-11">
          <div className="w-full max-w-md">
            <div className="flex flex-col items-center mb-6 text-center">
              <img
                src={"/logo.png"}
                alt="SchedConnect"
                className="w-20 h-20 mb-3 object-contain"
              />
              <span
                style={{ color: "#19256c" }}
                className="font-extrabold text-3xl tracking-tight"
              >
                Sched<span style={{ color: "#dea400" }}>Connect</span>
              </span>
              <h2 style={{ color: "#64748b" }} className="text-sm mt-1.5">
                {pageTitle}
              </h2>
            </div>

            {/* 1. Email (+ Matricule pour enseignant) */}
            {step === "email" && (
              <form onSubmit={handleSendCode} className="space-y-4">
                {isTeacherActivation && (
                  <div>
                    <label
                      style={{ color: "#19256c" }}
                      className="block mb-1.5 text-xs font-bold uppercase tracking-wider"
                    >
                      Matricule enseignant
                    </label>
                    <div className="relative">
                      <div
                        style={{ color: "#64748b" }}
                        className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none"
                      >
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        name="matricule"
                        value={form.matricule}
                        onChange={handleChange}
                        required
                        style={inputStyle}
                        className={inputClass}
                        placeholder="EX: ENS-2024-001"
                        autoComplete="off"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    style={{ color: "#19256c" }}
                    className="block mb-1.5 text-xs font-bold uppercase tracking-wider"
                  >
                    Adresse Email
                  </label>
                  <div className="relative">
                    <div
                      style={{ color: "#64748b" }}
                      className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none"
                    >
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      required
                      style={inputStyle}
                      className={inputClass}
                      placeholder="exemple@gmail.com"
                    />
                  </div>
                </div>

                <div
                  style={{ backgroundColor: "#f5f7fc", borderColor: "#e2e8f0" }}
                  className="p-3.5 border rounded-2xl flex items-start gap-2.5"
                >
                  <Info
                    style={{ color: "#dea400" }}
                    className="w-4 h-4 shrink-0 mt-0.5"
                  />
                  <p
                    style={{ color: "#64748b" }}
                    className="text-xs leading-relaxed"
                  >
                    <span style={{ color: "#19256c" }} className="font-bold">
                      Information :{" "}
                    </span>
                    {pageSubtitle}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{ backgroundColor: "#19256c", color: "#ffffff" }}
                  className="w-full font-semibold hover:opacity-95 rounded-xl text-sm py-3 text-center shadow-md shadow-[#19256c]/20 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60"
                >
                  {loading
                    ? "Envoi en cours..."
                    : isTeacherActivation
                    ? "Vérifier et envoyer le code"
                    : isFirstLogin
                    ? "Envoyer le code de vérification"
                    : "Vérifier mon email"}
                </button>
              </form>
            )}

            {/* 2. Vérification du code à 6 chiffres */}
            {step === "code" && (
              <form onSubmit={handleVerifyCode} className="space-y-5">
                <div
                  style={{ backgroundColor: "#f5f7fc", borderColor: "#e2e8f0" }}
                  className="p-3.5 border rounded-2xl flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-xl bg-[#19256c]/10 text-[#19256c] flex items-center justify-center shrink-0 mt-0.5">
                    <Mail className="w-4 h-4" />
                  </div>
                  <p
                    style={{ color: "#64748b" }}
                    className="text-xs leading-relaxed"
                  >
                    Un code à 6 chiffres a été envoyé à{" "}
                    <span
                      style={{ color: "#19256c" }}
                      className="font-bold break-all"
                    >
                      {form.email}
                    </span>
                    .
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      style={{ color: "#19256c" }}
                      className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                    >
                      <ShieldCheck
                        style={{ color: codeValid ? "#10b981" : "#dea400" }}
                        className="w-4 h-4"
                      />
                      Code de vérification
                    </label>

                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={cooldown > 0 || isCodeBusy}
                      className="text-xs font-semibold text-[#19256c] hover:text-[#dea400] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RotateCw
                        className={`w-3 h-3 ${resending ? "animate-spin" : ""}`}
                      />
                      {cooldown > 0
                        ? `Renvoyer (${cooldown}s)`
                        : "Renvoyer le code"}
                    </button>
                  </div>

                  <div
                    className={`grid grid-cols-6 gap-2 p-2 rounded-2xl border-2 transition-all ${
                      codeValid
                        ? "border-emerald-500 bg-emerald-50/40"
                        : "border-transparent"
                    }`}
                  >
                    {digits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => (inputsRef.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        autoComplete={idx === 0 ? "one-time-code" : "off"}
                        maxLength={6}
                        value={digit}
                        disabled={isCodeBusy}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        aria-label={`Chiffre ${idx + 1}`}
                        className={`h-12 text-center text-lg font-extrabold rounded-xl border-2 transition-all focus:outline-none focus:ring-2 ${
                          codeValid
                            ? "bg-emerald-50 border-emerald-500 text-emerald-700 focus:ring-emerald-500/20 focus:border-emerald-500"
                            : digit
                            ? "bg-white border-[#19256c] text-[#19256c] focus:ring-[#19256c]/20 focus:border-[#19256c]"
                            : "bg-[#f5f7fc] border-[#e2e8f0] text-[#19256c] focus:ring-[#19256c]/20 focus:border-[#19256c] focus:bg-white"
                        }`}
                      />
                    ))}
                  </div>

                  {codeValid && (
                    <p className="mt-2 text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Code correct
                    </p>
                  )}

                  {verifyingCode && !codeValid && (
                    <p className="mt-2 text-xs font-semibold text-[#19256c]">
                      Vérification en cours...
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={resetAllToEmail}
                  disabled={isCodeBusy}
                  style={{
                    backgroundColor: "#ffffff",
                    borderColor: "#e2e8f0",
                    color: "#19256c",
                  }}
                  className="w-full py-2.5 border font-semibold text-sm rounded-xl hover:bg-[#f5f7fc] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Retour
                </button>
              </form>
            )}

            {/* 3. Modification / Création du mot de passe */}
            {step === "password" && (
              <form onSubmit={handleSubmitPassword} className="space-y-4">
                {(isFirstLogin || isTeacherActivation) && (
                  <div
                    style={{
                      backgroundColor: "#f5f7fc",
                      borderColor: "#e2e8f0",
                    }}
                    className="p-3 border rounded-2xl flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 font-semibold text-[#19256c]">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      {isTeacherActivation
                        ? `${form.matricule} • ${form.email}`
                        : form.email}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        lastAttemptedCodeRef.current = "";
                        setCodeValid(false);
                        setStep("code");
                      }}
                      className="font-bold text-[#dea400] hover:underline cursor-pointer"
                    >
                      Changer le code
                    </button>
                  </div>
                )}

                {!isFirstLogin && !isTeacherActivation && (
                  <div>
                    <label
                      style={{ color: "#19256c" }}
                      className="block mb-1.5 text-xs font-bold uppercase tracking-wider"
                    >
                      Adresse Email
                    </label>
                    <div className="relative">
                      <div
                        style={{ color: "#64748b" }}
                        className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none"
                      >
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        disabled
                        style={{
                          backgroundColor: "#f5f7fc",
                          borderColor: "#e2e8f0",
                          color: "#64748b",
                        }}
                        className="border text-sm rounded-xl block w-full ps-10 p-3 cursor-not-allowed"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    style={{ color: "#19256c" }}
                    className="block mb-1.5 text-xs font-bold uppercase tracking-wider"
                  >
                    {isFirstLogin || isTeacherActivation
                      ? "Créer un mot de passe"
                      : "Nouveau mot de passe"}
                  </label>
                  <div className="relative">
                    <div
                      style={{ color: "#64748b" }}
                      className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none"
                    >
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      disabled={loading}
                      required
                      placeholder="••••••••"
                      style={inputStyle}
                      className={`${inputClass} pe-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#19256c] cursor-pointer"
                      aria-label="Afficher ou masquer le mot de passe"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p style={{ color: "#64748b" }} className="text-[11px] mt-1">
                    Minimum 6 caractères
                  </p>
                </div>

                <div>
                  <label
                    style={{ color: "#19256c" }}
                    className="block mb-1.5 text-xs font-bold uppercase tracking-wider"
                  >
                    Confirmer le mot de passe
                  </label>
                  <div className="relative">
                    <div
                      style={{ color: "#64748b" }}
                      className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none"
                    >
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showConfirm ? "text" : "password"}
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      disabled={loading}
                      required
                      placeholder="••••••••"
                      style={inputStyle}
                      className={`${inputClass} pe-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((s) => !s)}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#19256c] cursor-pointer"
                      aria-label="Afficher ou masquer la confirmation"
                    >
                      {showConfirm ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{ backgroundColor: "#19256c", color: "#ffffff" }}
                  className="w-full font-semibold hover:opacity-95 rounded-xl text-sm py-3 text-center shadow-md shadow-[#19256c]/20 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60"
                >
                  {loading
                    ? "Enregistrement..."
                    : isFirstLogin || isTeacherActivation
                    ? "Activer mon compte"
                    : "Enregistrer le mot de passe"}
                </button>

                <button
                  type="button"
                  onClick={resetAllToEmail}
                  disabled={loading}
                  style={{
                    backgroundColor: "#ffffff",
                    borderColor: "#e2e8f0",
                    color: "#19256c",
                  }}
                  className="w-full py-2.5 border font-semibold text-sm rounded-xl hover:bg-[#f5f7fc] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Retour
                </button>
              </form>
            )}

            <p
              style={{ color: "#64748b" }}
              className="mt-6 text-center text-xs"
            >
              {isFirstLogin || isTeacherActivation ? "Déjà un compte ? " : "Retour à la "}
              <Link
                to="/login"
                style={{ color: "#dea400" }}
                className="font-bold hover:underline"
              >
                {isFirstLogin || isTeacherActivation ? "Se connecter" : "Page de connexion"}
              </Link>
            </p>
          </div>
        </div>

        {/* Visuel DROITE */}
        <div
          style={{ backgroundColor: "#19256c" }}
          className="hidden md:flex w-1/2 relative justify-center items-center p-12 overflow-hidden"
        >
          <div
            style={{ backgroundColor: "#dea400" }}
            className="w-72 h-72 rounded-full opacity-10 blur-3xl absolute -top-16 -right-16 pointer-events-none"
          />
          <div className="relative z-10 flex flex-col items-center text-center">
            <img
              src={Office}
              alt="Workspace"
              className="w-60 h-60 object-contain drop-shadow-xl mb-6"
            />
            <span
              style={{
                backgroundColor: "rgba(222, 164, 0, 0.16)",
                color: "#dea400",
              }}
              className="text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-3"
            >
              {isTeacherActivation ? "Espace enseignant" : "Sécurité et accès"}
            </span>
            <h3 style={{ color: "#ffffff" }} className="font-bold text-lg">
              {isTeacherActivation
                ? "Activation de votre compte enseignant"
                : "Sécurité et Accès Simplifiés"}
            </h3>
            <p className="text-indigo-100/80 text-xs mt-2 max-w-xs leading-relaxed">
              {isTeacherActivation
                ? "Activez votre compte grâce à votre matricule et un code envoyé par email."
                : "Activez votre compte en toute sécurité grâce à un code de vérification envoyé par email."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}