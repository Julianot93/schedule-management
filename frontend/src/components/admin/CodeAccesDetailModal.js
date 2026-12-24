import { FiX, FiKey, FiCalendar, FiUser, FiAlertCircle, FiShield, FiClock } from 'react-icons/fi';

function CodeAccesDetailModal({ open, code, onClose }) {
  if (!open || !code) return null;

  const formatDateTimeFr = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isExpired = code.dateExpiration && new Date(code.dateExpiration) < new Date();
  const isActive = code.estActive && !isExpired;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-detail-title"
    >
      <div className="w-full max-w-md bg-ift-white border border-slate-200/80 rounded-2xl overflow-hidden max-h-[92vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 id="code-detail-title" className="text-xl font-bold text-slate-900">
              Détail du code d'accès
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ID : {code.id.slice(0, 8)}…{code.id.slice(-4)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors shrink-0 cursor-pointer"
            aria-label="Fermer"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Statut */}
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-ift-white border border-slate-200/80">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              isActive ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-600 border border-slate-200/80'
            }`}>
              {isActive ? <FiShield className="w-5 h-5" /> : <FiAlertCircle className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Statut</p>
              <p className={`font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-700'}`}>
                {isActive ? 'Actif et utilisable' : 'Inactif ou expiré'}
              </p>
            </div>
          </div>

          {/* Promotion */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
              <FiUser className="w-5 h-5 text-ift-primary" />
              <div>
                <p className="text-xs font-medium text-slate-500">Mention</p>
                <p className="font-medium text-ift-primary">{code.mentionNom || `Mention #${code.mentionId}`}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
              <FiKey className="w-5 h-5 text-ift-primary" />
              <div>
                <p className="text-xs font-medium text-slate-500">Niveau</p>
                <p className="font-medium text-ift-primary">{code.niveauIntitule || `Niveau #${code.niveauId}`}</p>
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-ift-white border border-slate-200/80">
                <p className="text-xs font-medium text-slate-500">Création</p>
                <p className="text-sm font-medium text-slate-800">{formatDateTimeFr(code.dateCreation)}</p>
              </div>
              {code.dateRenouvellement && (
                <div className="p-3 rounded-xl bg-ift-white border border-slate-200/80">
                  <p className="text-xs font-medium text-slate-500">Dernier renouvellement</p>
                  <p className="text-sm font-medium text-slate-800">{formatDateTimeFr(code.dateRenouvellement)}</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {code.dateExpiration && (
                <div className={`p-3 rounded-xl ${isExpired ? 'bg-red-50 border border-red-200' : 'bg-ift-white border border-slate-200/80'}`}>
                  <p className="text-xs font-medium text-slate-500">Expiration</p>
                  <p className={`text-sm font-medium ${isExpired ? 'text-red-700' : 'text-slate-800'}`}>
                    {formatDateTimeFr(code.dateExpiration)}
                    {isExpired && ' (expiré)'}
                  </p>
                </div>
              )}
              {code.dateDesactivation && (
                <div className="p-3 rounded-xl bg-ift-white border border-slate-200/80">
                  <p className="text-xs font-medium text-slate-500">Désactivation</p>
                  <p className="text-sm font-medium text-slate-700">{formatDateTimeFr(code.dateDesactivation)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Sécurité */}
          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-medium text-slate-500 mb-2">Sécurité</p>
            <div className="space-y-2 text-xs text-slate-600">
              <p>• Code haché avec scrypt (salt 16 octets, 100k itérations)</p>
              <p>• Jamais stocké en clair en base de données</p>
              <p>• Blocage 15 min après 5 échecs consécutifs</p>
              <p>• Session JWT 480 min, cookie HttpOnly/Secure/SameSite=Lax</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-ift-primary hover:opacity-95 text-ift-white text-sm font-semibold shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

function formatDateTimeFr(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default CodeAccesDetailModal;