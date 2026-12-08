import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, MapPin } from 'lucide-react';
import type { InstitutionInfo } from '../../types/portal.ts';
import { Reveal } from './shared.tsx';

interface LocalisationSectionProps {
  institutionInfo: InstitutionInfo;
}

export const LocalisationSection: React.FC<LocalisationSectionProps> = ({
  institutionInfo,
}) => {
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [selectedAgencyId, setSelectedAgencyId] =
    React.useState<string>('fianarantsoa');

  const { lat, lng } = institutionInfo.coordinates;
  const coordsText = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

  const minLon = (lng - 0.004).toFixed(6);
  const minLat = (lat - 0.003).toFixed(6);
  const maxLon = (lng + 0.004).toFixed(6);
  const maxLat = (lat + 0.003).toFixed(6);
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik&marker=${lat}%2C${lng}`;
  const osmExternalUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;

  const madagascarAgencies = useMemo(
    () => [
      {
        id: 'fianarantsoa',
        city: 'Fianarantsoa',
        subtitle: institutionInfo.addressLabel,
        addressLine: `IFT Ambalapaiso Ambony, Lot C109/3702, ${institutionInfo.city}`,
        statusLabel: 'Portail actif · Campus principal',
        isPrimary: true,
        osmEmbedUrl,
        osmExternalUrl,
      },
      {
        id: 'antananarivo',
        city: 'Antananarivo',
        subtitle: 'Antenne — Madagascar',
        addressLine: 'Autre implantation à Madagascar',
        statusLabel: 'Non couvert sur ce portail',
        isPrimary: false,
        osmEmbedUrl,
        osmExternalUrl,
      },
      {
        id: 'toamasina',
        city: 'Toamasina',
        subtitle: 'Antenne — Madagascar',
        addressLine: 'Autre implantation à Madagascar',
        statusLabel: 'Non couvert sur ce portail',
        isPrimary: false,
        osmEmbedUrl,
        osmExternalUrl,
      },
      {
        id: 'mahajanga',
        city: 'Mahajanga',
        subtitle: 'Antenne — Madagascar',
        addressLine: 'Autre implantation à Madagascar',
        statusLabel: 'Non couvert sur ce portail',
        isPrimary: false,
        osmEmbedUrl,
        osmExternalUrl,
      },
    ],
    [
      institutionInfo.addressLabel,
      institutionInfo.city,
      osmEmbedUrl,
      osmExternalUrl,
    ],
  );

  const activeCampus =
    madagascarAgencies.find((agency) => agency.id === selectedAgencyId) ??
    madagascarAgencies[0];

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coordsText);
      setCopiedCoords(true);
      window.setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      // Ignorer si le presse-papiers n'est pas autorisé
    }
  };

  return (
    <section
      id="localisation"
      className="scroll-mt-24 bg-white border border-[#e2e8f0] rounded-2xl overflow-hidden"
    >
      {/* En-tête de la section */}
      <div className="p-6 border-b border-[#e2e8f0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#64748b]">
            <MapPin className="w-3.5 h-3.5 text-[#9a6f00]" />
            <span>
              {activeCampus.isPrimary
                ? institutionInfo.addressLabel
                : activeCampus.subtitle}
            </span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-[#19256c]">
            Agences IFT à Madagascar &amp; localisation — {activeCampus.city}
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            {activeCampus.isPrimary ? (
              <>
                Coordonnées GPS :{' '}
                <span className="font-mono-tabular font-semibold text-[#19256c]">
                  {coordsText}
                </span>
              </>
            ) : (
              <span>
                Cette plateforme est dédiée uniquement à l&apos;IFT de
                Fianarantsoa pour le moment.
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopyCoords()}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#e2e8f0] hover:border-[#19256c] text-xs font-semibold text-[#19256c] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedCoords ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Coordonnées copiées</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copier GPS</span>
              </>
            )}
          </button>

          <a
            href={activeCampus.osmExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Ouvrir dans OpenStreetMap</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Corps : Liste des agences à gauche + Carte OpenStreetMap à droite */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Colonne gauche : Annuaire des agences IFT */}
        <aside
          aria-label="Agences IFT à Madagascar"
          className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#e2e8f0] bg-white p-5"
        >
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748b] mb-5">
            Agences IFT à Madagascar
          </h3>

          <ul className="divide-y divide-[#e2e8f0]">
            {madagascarAgencies.map((agency) => {
              const isSelected = agency.id === selectedAgencyId;

              return (
                <li key={agency.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedAgencyId(agency.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left py-4 px-3 transition-colors
              border-l-[3px] cursor-pointer
              ${
                isSelected
                  ? 'border-[#dea400] text-[#19256c] font-bold bg-[#f8fafc]'
                  : 'border-transparent text-[#475569] hover:text-[#19256c] hover:bg-[#f8fafc]'
              }`}
                  >
                    <span className="text-lg">{agency.city}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="mt-6 text-xs text-[#64748b] leading-relaxed">
            Le portail est actuellement dédié exclusivement à l'IFT de
            Fianarantsoa.
          </p>
        </aside>
        {/* Colonne droite : Carte OpenStreetMap */}
        <div className="lg:col-span-8 p-3 sm:p-4 lg:p-5 bg-white">
          <div className="h-[340px] sm:h-[420px] lg:h-[460px] rounded-xl overflow-hidden border border-[#e2e8f0] shadow-sm">
            <iframe
              key={activeCampus.id}
              title={`Carte OpenStreetMap — Localisation de l'IFT ${activeCampus.city}`}
              src={activeCampus.osmEmbedUrl}
              loading="lazy"
              className="w-full h-full border-0"
            />
          </div>
        </div>
      </div>
    </section>
  );
};