import { useState, useEffect } from "react";
import { FiDownload, FiCheckCircle, FiXCircle, FiArrowRight } from "react-icons/fi";

const swalTheme = {
  backdrop: "rgba(25, 37, 108, 0.35)",
  confirmButtonColor: "#19256c"
};

export default function InstallPrompt({ onInstall }) {
  const [showInstall, setShowInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstall(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Détecter si déjà installé (standalone)
    const isInstalled = window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (isInstalled) setShowInstall(false);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      onInstall?.();
      setShowInstall(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => setShowInstall(false);

  if (!showInstall) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 sm:p-6 animate-in slide-in-from-bottom fade-in duration-300">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-ift-primary text-white flex items-center justify-center shrink-0">
          <FiDownload className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-900 text-sm">Installer SchedConnect</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Ajoutez SchedConnect à votre écran d'accueil pour un accès rapide et les notifications.
          </p>
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 text-slate-400 hover:text-slate-600"
          aria-label="Fermer"
        >
          <FiXCircle className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <button
          onClick={handleInstall}
          className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-ift-primary hover:bg-[#141f59] transition-colors"
        >
          <FiArrowRight className="w-4 h-4 mr-1.5" /> Installer
        </button>
        <button
          onClick={handleDismiss}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
        >
          Plus tard
        </button>
      </div>
    </div>
  );
}
