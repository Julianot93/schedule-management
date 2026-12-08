import { useEffect, useState } from 'react';
import { FiKey, FiCopy as Copy, FiArrowRight as ArrowRight, FiCheck as ShieldCheck } from 'react-icons/fi';
import api from '../../hooks/api';

export default function CodeAccesGeneration() {
  const [mentions, setMentions] = useState([]);
  const [niveaux, setNiveaux] = useState([]);
  const [loadingRefs, setLoadingRefs] = useState(true);
  const [refsError, setRefsError] = useState(null);

  const [form, setForm] = useState({ mentionId: '', niveauId: '', dateExpiration: '' });
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState(null);
  const [generatedCode, setGeneratedCode] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/mention').then((r) => setMentions(r.data ?? [])).catch(() => setMentions([])),
      api.get('/niveau').then((r) => setNiveaux(r.data ?? [])).catch(() => setNiveaux([])),
    ]).finally(() => setLoadingRefs(false));
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setGenError(null);
    setGeneratedCode(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGenError(null);
    setGeneratedCode(null);
    setGenerating(true);

    try {
      const rep = await api.post('/admin/access-codes', {
        mentionId: parseInt(form.mentionId, 10),
        niveauId: parseInt(form.niveauId, 10),
        dateExpiration: form.dateExpiration || null,
      });

      const data = rep.data;
      setGeneratedCode(data.codeAffichage || data.code || null);
    } catch (err) {
      setGenError(
        err.response?.data?.message ||
        err.response?.data?.erreur ||
        'Échec de la génération du code d’accès.',
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!generatedCode) return;
    navigator.clipboard.writeText(generatedCode).then(() => {
      const btn = document.getElementById('copy-btn');
      if (btn) {
        btn.innerHTML = <span>Copié !</span>;
        setTimeout(() => {
          btn.innerHTML = (
            <>
              <Copy className="w-4 h-4 mr-1" />
              Copier le code
            </>
          );
        }, 1500);
      }
    });
  };

  if (loadingRefs) {
    return <div className="p-6 text-center text-slate-500">Chargement des mentions et niveaux…</div>;
  }

  if (refsError) {
    return <div className="p-6 text-center text-red-600">{refsError}</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#19256c]">Génération de codes d’accès</h1>
        <p className="text-slate-600 mt-1">
          Créez un code d’accès pour une promotion (mention + niveau). Le code est affiché une seule fois : communiquez-le à l’étudiant.
        </p>
      </div>

      {genError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">{genError}</div>
      )}

      {generatedCode && (
        <div className="bg-[#f0fdf4] border border-[#86efac] rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <ShieldCheck className="w-5 h-5 text-green-600" />
            <h2 className="text-lg font-bold text-[#19256c]">Code d’accès généré</h2>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={generatedCode}
              readOnly
              className="flex-1 px-4 py-3 bg-white border border-[#e2e8f0] rounded-lg text-lg font-mono font-bold text-[#19256c] focus:outline-none"
            />
            <button
              id="copy-btn"
              onClick={handleCopy}
              className="px-4 py-3 rounded-lg bg-[#19256c] text-white text-sm font-semibold hover:bg-[#131d56] transition-colors"
            >
              <Copy className="w-4 h-4 mr-1" />
              Copier le code
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Ce code est haché en base de données. Il ne sera plus affiché après cette page.
          </p>
        </div>
      )}

      <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#19256c] mb-4">Nouveau code d’accès</h2>
        <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#19256c] mb-1">Mention</label>
              <select
                name="mentionId"
                value={form.mentionId}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20"
              >
                <option value="">Choisir une mention</option>
                {mentions.map((m) => (
                  <option key={m.idMent || m.id} value={m.idMent || m.id}>
                    {m.nomMent || m.nom}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#19256c] mb-1">Niveau</label>
              <select
                name="niveauId"
                value={form.niveauId}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20"
              >
                <option value="">Choisir un niveau</option>
                {niveaux.map((n) => (
                  <option key={n.idNiv || n.id} value={n.idNiv || n.id}>
                    {n.intitule}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#19256c] mb-1">Date d’expiration (optionnelle)</label>
            <input
              type="date"
              name="dateExpiration"
              value={form.dateExpiration}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20"
            />
          </div>
          <button
            type="submit"
            disabled={generating || !form.mentionId || !form.niveauId}
            className="px-5 py-2 rounded-lg bg-[#19256c] text-white text-sm font-semibold hover:bg-[#131d56] disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {generating ? (
              <>
                <ArrowRight className="w-4 h-4 animate-spin" />
                Génération…
              </>
            ) : (
              <>
                <FiKey className="w-4 h-4" />
                Générer le code
              </>
            )}
          </button>
        </form>
      </div>

      <div className="bg-[#f5f7fc] border border-[#e2e8f0] rounded-xl p-4">
        <h3 className="text-sm font-medium text-[#19256c] mb-2">Comment ça marche</h3>
        <ul className="text-sm text-slate-600 space-y-1 list-disc pl-5">
          <li>Sélectionnez la mention et le niveau de la promotion.</li>
          <li>Cliquez sur « Générer le code » : un code au format <code className="font-mono">IFT-XXXX-YYYY</code> est créé.</li>
          <li>Copiez le code et communiquez-le à l’étudiant (il ne s’affiche qu’une fois).</li>
          <li>L’étudiant saisit ce code + sa mention/niveau sur le portail pour accéder à son emploi du temps.</li>
        </ul>
      </div>
    </div>
  );
}
