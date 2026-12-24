import { useEffect, useState } from 'react';
import { FiX, FiCopy, FiCheck, FiKey, FiShield } from 'react-icons/fi';

function CodeAccesRenewModal({
  open,
  code,
  saving,
  onClose,
  onSubmit,
}) {
  const [dateExpiration, setDateExpiration] = useState('');
  const [generatedCode, setGeneratedCode] = useState(null);
  const [localError, setLocalError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setDateExpiration('');
      setGeneratedCode(null);
      setLocalError(null);
      setCopied(false);
    }
  }, [open, code?.id]);

  const handleCopy = async () => {
    if (!generatedCode) return;
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setLocalError('Copie impossible : sélectionnez le code et copiez-le manuellement.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);
    setGeneratedCode(null);

    try {
      const newCode = await onSubmit(code.id, dateExpiration || null);
      if (newCode) {
        setGeneratedCode(newCode);
      }
    } catch (err) {
      setLocalError(err || 'Échec du renouvellement.');
    }
  };

  if (!open || !code) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-renew-title"
    >
      <div className="w-full max-w-md bg-ift-white border border-slate-200/80 rounded-2xl overflow-hidden max-h-[92vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 id="code-renew-title" className="text-xl font-bold text-slate-900">
              Renouveler le code d'accès
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Un nouveau code sera généré. L'ancien code deviendra invalide immédiatement.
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

        {generatedCode ? (
          <div className="p-6 space-y-5 bg-emerald-50 border-b border-slate-200/80">
            <div className="flex items-center gap-3 mb-2">
              <FiShield className="w-5 h-5 text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-900">Nouveau code généré</h3>
            </div>
            <div className="flex gap-3">
              <input
                type="text"
                value={generatedCode}
                readOnly
                className="flex-1 px-4 py-3 bg-ift-white border border-slate-200 rounded-xl text-lg font-mono font-bold text-ift-primary focus:outline-none"
              />
              <button
                id="renew-copy-btn"
                onClick={handleCopy}
                className="px-4 py-3 rounded-xl bg-ift-primary text-ift-white text-sm font-semibold shadow-sm hover:opacity-95 transition-all active:scale-[0.98] cursor-pointer inline-flex items-center gap-2"
              >
                {copied ? <FiCheck className="w-4 h-4" /> : <FiCopy className="w-4 h-4" />}
                {copied ? 'Copié !' : 'Copier le code'}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Ce code est affiché une seule fois. Communiquez-le à l'étudiant concerné.
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-ift-primary hover:opacity-95 text-ift-white text-sm font-semibold shadow-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {localError && (
              <div role="alert" className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl">
                {localError}
              </div>
            )}

            <div>
              <p className="text-sm text-slate-600 mb-3">
                Renouvellement pour : <strong className="text-ift-primary">
                  {code.mentionNom || `Mention #${code.mentionId}`} / {code.niveauIntitule || `Niveau #${code.niveauId}`}
                </strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Nouvelle date d'expiration (optionnelle)
              </label>
              <input
                type="date"
                value={dateExpiration}
                onChange={(e) => setDateExpiration(e.target.value)}
                className="w-full border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-ift-primary transition-all text-slate-800"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                {saving ? (
                  <>
                    <FiKey className="w-4 h-4 animate-spin" />
                    Renouvellement…
                  </>
                ) : (
                  <>
                    <FiKey className="w-4 h-4" />
                    Renouveler et afficher le code
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default CodeAccesRenewModal;