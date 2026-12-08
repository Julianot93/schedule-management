import { useState, useEffect } from "react";
import { FiBell, FiPhone, FiCheckCircle, FiXCircle, FiKey } from "react-icons/fi";
import { usePushSubscription } from "../../hooks/usePushSubscription";
import api from "../../hooks/api";
import Swal from "sweetalert2";

const swalTheme = {
  backdrop: "rgba(25, 37, 108, 0.35)",
  confirmButtonColor: "#19256c"
};

export default function PushSubscriptionManager() {
  const {
    isSupported,
    subscriptions,
    loading,
    vapidKey,
    mentions,
    niveaux,
    codeValide,
    validerCodeAcces,
    subscribe,
    unsubscribe
  } = usePushSubscription();
  const [enabled, setEnabled] = useState(false);
  const [codeAcces, setCodeAcces] = useState("");
  const [mentionId, setMentionId] = useState(null);
  const [niveauId, setNiveauId] = useState(null);
  const [validationMessage, setValidationMessage] = useState("");

  useEffect(() => {
    setEnabled(subscriptions.length > 0);
  }, [subscriptions]);

  useEffect(() => {
    if (codeValide) {
      setCodeAcces(codeValide.codeAcces);
      setMentionId(codeValide.mentionId);
      setNiveauId(codeValide.niveauId);
      setValidationMessage("");
    }
  }, [codeValide]);

  const handleValiderCode = async () => {
    const code = codeAcces.trim();
    if (!code) {
      setValidationMessage("Veuillez saisir un code d'accès.");
      return;
    }
    const resultat = await validerCodeAcces(code);
    if (!resultat.estValide) {
      setValidationMessage(resultat.message || "Code d'accès invalide.");
    } else {
      setValidationMessage(`Code validé : ${resultat.mentionNom} - ${resultat.niveauIntitule}`);
      Swal.fire({
        ...swalTheme,
        icon: "success",
        title: "Accès validé",
        text: `Vous êtes rattaché à ${resultat.mentionNom} (${resultat.niveauIntitule}).`,
        timer: 2500,
        showConfirmButton: false
      });
    }
  };

  const handleSubscribe = async () => {
    const ok = await subscribe(
      codeValide?.codeAcces || null,
      codeValide?.mentionId || null,
      codeValide?.niveauId || null
    );
    if (ok) {
      setEnabled(true);
      Swal.fire({
        ...swalTheme,
        icon: "success",
        title: "Notifications activées",
        text: "Vous recevrez désormais les notifications SchedConnect pour votre mention et niveau.",
        timer: 2500,
        showConfirmButton: false
      });
    } else {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Échec",
        text: "Impossible d'activer les notifications push."
      });
    }
  };

  const handleUnsubscribe = async (endpoint) => {
    await unsubscribe(endpoint);
    if (subscriptions.length <= 1) setEnabled(false);
  };

  if (!isSupported) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
        <h3 className="text-lg font-bold text-slate-900 mb-2">Notifications push</h3>
        <p className="text-slate-600 text-sm mb-4">
          Votre navigateur ne supporte pas les notifications push.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
      <div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Notifications push</h3>
        <p className="text-slate-600 text-sm mb-4">
          Recevez les alertes SchedConnect même lorsque l'application est fermée.
        </p>
      </div>

      {!enabled && !loading && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1 uppercase tracking-wider">
              Code d'accès étudiant (IFT)
            </label>
            <div className="flex gap-2">
              <input
                value={codeAcces}
                onChange={(e) => setCodeAcces(e.target.value)}
                placeholder="Ex: BTP-L1-2026"
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              />
              <button
                onClick={handleValiderCode}
                disabled={loading}
                className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-ift-primary hover:bg-[#141f59] transition-colors disabled:opacity-50"
              >
                Valider
              </button>
            </div>
            {validationMessage && (
              <p className={`text-xs mt-1 ${validationMessage.startsWith("Code validé") ? "text-emerald-700" : "text-rose-600"}`}>
                {validationMessage}
              </p>
            )}
          </div>

          {codeValide && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
              <p className="text-xs font-medium text-blue-800 mb-1">
                <FiKey className="w-3 h-3 mr-1" /> Compte rattaché :
              </p>
              <p className="text-sm text-blue-900 font-semibold">
                {codeValide.mentionNom} — {codeValide.niveauIntitule}
              </p>
            </div>
          )}

          {!codeValide && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
              <p className="text-sm text-amber-800">
                Vous devez valider votre code d'accès étudiant pour recevoir les notifications
                ciblées à votre mention et votre niveau.
              </p>
            </div>
          )}
        </div>
      )}

      {codeValide && !enabled && !loading && (
        <button
          onClick={handleSubscribe}
          disabled={loading}
          className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-ift-primary hover:bg-[#141f59] transition-colors"
        >
          {loading ? "Activation…" : "Activer les notifications push"}
        </button>
      )}

      {enabled && !loading && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <p className="text-sm text-emerald-800 flex items-center gap-2">
            <FiCheckCircle className="w-4 h-4" />
            Notifications push activées pour {codeValide?.mentionNom} — {codeValide?.niveauIntitule}.
          </p>
        </div>
      )}

      {subscriptions.length > 0 && (
        <div>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Appareils enregistrés</p>
          <div className="space-y-2">
            {subscriptions.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between px-4 py-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <FiPhone className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {sub.endpoint.substring(0, 60)}…
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(sub.dateCreation).toLocaleDateString("fr-FR")}
                      {sub.codeAcces ? ` • ${sub.codeAcces}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleUnsubscribe(sub.endpoint)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                  aria-label="Désactiver cet appareil"
                >
                  <FiXCircle className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
