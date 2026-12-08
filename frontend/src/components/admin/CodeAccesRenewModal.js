import { useState } from 'react';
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

  const handleCopy = () => {
    if (!generatedCode) return;
    navigator.clipboard.writeText(generatedCode).then(() => {
      const btn = document.getElementById('renew-copy-btn');
      if (btn) {
        btn.innerHTML = <span className="inline-flex items-center gap-1"><FiCheck className="w-4 h-4" /> Copié !</span>;
        setTimeout(() => {
          btn.innerHTML = <><FiCopy className="w-4 h-4 mr-1" /> Copier le code</>;
        }, 1500);
      }
    });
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19256c]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-renew-title"
    >
      <div className="w-full max-w-md bg-white border border-[#e2e8f0] rounded-xl overflow-hidden max-h-[92vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] bg-[#f5f7fc]/60">
          <div>
            <h2 id="code-renew-title" className="text-lg font-bold text-[#19256c]">
              Renouveler le code d'accès
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Un nouveau code sera généré. L'ancien code deviendra invalide immédiatement.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-[#19256c] rounded-lg hover:bg-white transition-colors"
            aria-label="Fermer"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        {generatedCode ? (
          <div className="p-6 space-y-5 bg-[#f0fdf4] border-b border-[#e2e8f0]">
            <div className="flex items-center gap-3 mb-2">
              <FiShield className="w-5 h-5 text-green-600" />
              <h3 className="text-lg font-bold text-[#19256c]">Nouveau code généré</h3>
            </div>
            <div className="flex gap-3">
              <input
                type="text"
                value={generatedCode}
                readOnly
                className="flex-1 px-4 py-3 bg-white border border-[#e2e8f0] rounded-lg text-lg font-mono font-bold text-[#19256c] focus:outline-none"
              />
              <button
                id="renew-copy-btn"
                onClick={handleCopy}
                className="px-4 py-3 rounded-lg bg-[#19256c] text-white text-sm font-semibold hover:bg-[#131d56] transition-colors"
              >
                <FiCopy className="w-4 h-4 mr-1" />
                Copier le code
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Ce code est affiché une seule fois. Communiquez-le à l'étudiant concerné.
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold"
              >
                Fermer
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {localError && (
              <div role="alert" className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {localError}
              </div>
            )}

            <div>
              <p className="text-sm text-slate-600 mb-3">
                Renouvellement pour : <strong className="text-[#19256c]">
                  {code.mentionNom || `Mention #${code.mentionId}`} / {code.niveauIntitule || `Niveau #${code.niveauId}`}
                </strong>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#19256c] mb-1.5">
                Nouvelle date d'expiration (optionnelle)
              </label>
              <input
                type="date"
                value={dateExpiration}
                onChange={(e) => setDateExpiration(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#e2e8f0]">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold text-[#19256c] bg-white border border-[#e2e8f0] hover:bg-[#f5f7fc] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#19256c] hover:bg-[#131d56] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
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