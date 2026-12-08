import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';

interface AccessGateProps {
  onAuthenticated: (token: string) => void;
  onBackToPublic?: () => void;
}

interface MentionRef {
  id: string;
  nom: string;
}

const NIVEAUX: { id: string; label: string }[] = [
  { id: 'L1', label: 'Licence 1' },
  { id: 'L2', label: 'Licence 2' },
  { id: 'L3', label: 'Licence 3' },
  { id: 'M1', label: 'Master 1' },
  { id: 'M2', label: 'Master 2' },
];

export const AccessGate: React.FC<AccessGateProps> = ({
  onAuthenticated,
  onBackToPublic,
}) => {
  const [mentions, setMentions] = useState<MentionRef[]>([]);
  const [selectedMentionId, setSelectedMentionId] = useState<string>('');
  const [selectedNiveauId, setSelectedNiveauId] = useState<string>('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMentions, setLoadingMentions] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/public/institution');
        if (!res.ok) throw new Error('Impossible de charger les mentions.');
        const data = await res.json() as { mentions: MentionRef[] };
        setMentions(data.mentions ?? []);
      } catch {
        setMentions([]);
      } finally {
        setLoadingMentions(false);
      }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedMentionId) {
      setError('Veuillez sélectionner une mention.');
      return;
    }
    if (!selectedNiveauId) {
      setError('Veuillez sélectionner un niveau.');
      return;
    }
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Veuillez saisir le code d’accès.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mentionId: selectedMentionId,
          niveauId: selectedNiveauId,
          accessCode: trimmed,
        }),
      });

      const payload = (await response.json()) as { token?: string; error?: string };
      if (!response.ok || !payload.token) {
        setError(payload.error || 'Code d’accès, mention ou niveau invalide.');
        return;
      }

      onAuthenticated(payload.token);
    } catch {
      setError('Erreur de connexion au serveur académique. Veuillez réessayer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fc] text-[#19256c] flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-6xl bg-white border border-[#e2e8f0] rounded-2xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Colonne institutionnelle gauche */}
          <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-[600px] bg-[#19256c] flex flex-col justify-between overflow-hidden">
            {!imgFailed ? (
              <img
                src="/src/assets/images/ift_campus_atrium_1796362896297.jpg"
                alt="Atrium moderne du campus de l'Institut de Formation Technique"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#19256c] via-[#131c54] to-[#0f1642]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#19256c]/95 via-[#19256c]/60 to-[#19256c]/35" />

            <div className="relative z-10 p-6 sm:p-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#dea400] flex items-center justify-center text-[#19256c] font-display font-bold text-lg">
                  S
                </div>
                <span className="font-display font-bold text-xl tracking-tight text-white">
                  SchedConnect
                </span>
              </div>
              <span className="text-xs font-medium text-white/85 tracking-wide">
                Portail IFT · 2026–2027
              </span>
            </div>

            <div className="relative z-10 p-6 sm:p-10 pt-12">
              <p className="text-xs font-medium tracking-wider uppercase text-[#dea400] mb-3">
                Institut de Formation Technique
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight tracking-tight max-w-xl">
                Vos emplois du temps et annonces académiques en accès direct.
              </h1>
              <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed max-w-lg">
                Consultez les séances par mention et niveau, suivez votre planning enseignant et accédez aux communiqués officiels de l’établissement sur tous vos appareils.
              </p>

              <div className="mt-8 pt-6 border-t border-white/20 grid grid-cols-3 gap-4 text-white">
                <div>
                  <p className="font-mono-tabular text-lg sm:text-xl font-medium text-[#dea400]">
                    5 Mentions
                  </p>
                  <p className="text-xs text-white/80 mt-0.5">De L1 à Master 2</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-lg sm:text-xl font-medium text-[#dea400]">
                    CM · TD · TP
                  </p>
                  <p className="text-xs text-white/80 mt-0.5">Salles &amp; horaires à jour</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-lg sm:text-xl font-medium text-[#dea400]">
                    Export PDF
                  </p>
                  <p className="text-xs text-white/80 mt-0.5">Consultation mobile</p>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne formulaire d'accès sécurisé */}
          <div className="lg:col-span-5 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
            <div className="max-w-md w-full mx-auto">
              {onBackToPublic && (
                <button
                  type="button"
                  onClick={onBackToPublic}
                  className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748b] hover:text-[#19256c] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Retour à Découvrir IFT</span>
                </button>
              )}

              <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#f5f7fc] border border-[#e2e8f0] text-[#19256c] mb-6">
                <Lock className="w-5 h-5" />
              </div>

              <h2 className="font-display text-2xl font-bold text-[#19256c] tracking-tight">
                Accès sécurisé au portail étudiant
              </h2>
              <p className="mt-2 text-sm text-[#64748b] leading-relaxed">
                Sélectionnez votre mention et votre niveau, puis saisissez le code d’accès
                communiqué par la Direction Pédagogique pour consulter votre planning et vos
                annonces.
              </p>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 font-medium"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="portal-mention"
                    className="block text-sm font-semibold text-[#19256c] mb-2"
                  >
                    Mention
                  </label>
                  <select
                    id="portal-mention"
                    value={selectedMentionId}
                    onChange={(e) => {
                      setSelectedMentionId(e.target.value);
                      setSelectedNiveauId('');
                    }}
                    disabled={loadingMentions}
                    className="w-full min-h-[44px] px-4 py-2.5 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-[#64748b]/70 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c] transition-colors"
                  >
                    <option value="">Choisir une mention…</option>
                    {loadingMentions ? (
                      <option disabled>Chargement…</option>
                    ) : (
                      mentions.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nom}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="portal-niveau"
                    className="block text-sm font-semibold text-[#19256c] mb-2"
                  >
                    Niveau
                  </label>
                  <select
                    id="portal-niveau"
                    value={selectedNiveauId}
                    onChange={(e) => setSelectedNiveauId(e.target.value)}
                    disabled={!selectedMentionId}
                    className="w-full min-h-[44px] px-4 py-2.5 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-[#64748b]/70 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c] transition-colors"
                  >
                    <option value="">Choisir un niveau…</option>
                    {NIVEAUX.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="portal-access-code"
                    className="block text-sm font-semibold text-[#19256c] mb-2"
                  >
                    Code d’accès
                  </label>
                  <div className="relative">
                    <input
                      id="portal-access-code"
                      type={showCode ? 'text' : 'password'}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      autoComplete="current-password"
                      placeholder="IFT-XXXX-YYYY"
                      className="w-full min-h-[44px] pl-4 pr-12 py-2.5 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-[#64748b]/70 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCode((prev) => !prev)}
                      aria-label={showCode ? 'Masquer le code' : 'Afficher le code'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-md text-[#64748b] hover:text-[#19256c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19256c]"
                    >
                      {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !selectedMentionId || !selectedNiveauId || !code.trim()}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#19256c] hover:bg-[#131d56] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400]"
                >
                  <span>
                    {isSubmitting ? 'Vérification en cours…' : 'Valider et accéder'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-7 pt-6 border-t border-[#e2e8f0] flex items-start gap-3 text-xs text-[#64748b]">
                <ShieldCheck className="w-4 h-4 text-[#19256c] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Session protégée par vérification serveur. En cas d’oubli du code,
                  rapprochez-vous du secrétariat pédagogique IFT.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
