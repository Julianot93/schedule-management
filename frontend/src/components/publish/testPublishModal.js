import React, { useState } from "react";
import PublishEdtModal from "../publish/publishEdtModal";
import { MOCK_EDT_EVENTS } from "../../data/mockEdtEvents";

const TestPublishModal = () => {
  const [isOpen, setIsOpen] = useState(true);
  const [useEmptyData, setUseEmptyData] = useState(false);
  const [lastPayload, setLastPayload] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");

  // Semaine du lundi 30 novembre au dimanche 6 décembre 2026
  const testWeekDate = new Date("2026-11-30T09:00:00");

  const activeEvents = useEmptyData ? [] : MOCK_EDT_EVENTS;

  const handlePublish = async (payload) => {
    setStatusMessage("");
    // Simulation d'un appel API (600 ms)
    await new Promise((resolve) => setTimeout(resolve, 600));

    console.log("Payload publié :", payload);
    setLastPayload(payload);
    setStatusMessage(
      `Publication simulée avec succès (${payload.classes.length} classes).`,
    );
    setIsOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f5f7fc] p-6 text-[#19256c]">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Barre de contrôle du test */}
        <div className="bg-white p-5 rounded-2xl border border-[#e2e8f0] shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-bold text-[#19256c]">
              Test — Modal de publication EDT (IFT)
            </h1>
            <p className="text-xs text-[#64748b] mt-1">
              Semaine de référence :{" "}
              <span className="font-mono text-[#19256c]">
                30 Nov – 6 Déc 2026
              </span>{" "}
              ·{" "}
              <span>
                {activeEvents.length} événements bruts injectés (dont cas
                limites)
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-[#64748b] bg-[#f5f7fc] px-3 py-2 rounded-lg border border-[#e2e8f0] cursor-pointer">
              <input
                type="checkbox"
                checked={useEmptyData}
                onChange={(e) => setUseEmptyData(e.target.checked)}
                className="accent-[#19256c] rounded cursor-pointer"
              />
              Simuler semaine vide
            </label>

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#19256c] hover:bg-[#19256c]/90 text-[#dea400] text-sm font-semibold transition-colors"
            >
              Ouvrir le modal
            </button>
          </div>
        </div>

        {/* Message de confirmation */}
        {statusMessage && (
          <div className="bg-white border-l-4 border-[#dea400] px-4 py-3 rounded-r-xl border border-[#e2e8f0] text-sm font-medium text-[#19256c]">
            {statusMessage}
          </div>
        )}

        {/* Aperçu du payload envoyé */}
        {lastPayload && (
          <div className="bg-white rounded-2xl border border-[#e2e8f0] overflow-hidden">
            <div className="px-4 py-3 bg-[#f5f7fc] border-b border-[#e2e8f0] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#19256c]">
                Dernier payload généré par onPublish(payload)
              </span>
              <button
                type="button"
                onClick={() => setLastPayload(null)}
                className="text-xs text-[#64748b] hover:text-[#19256c]"
              >
                Effacer
              </button>
            </div>
            <pre className="p-4 text-xs text-[#19256c] overflow-x-auto max-h-96">
              {JSON.stringify(lastPayload, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* Modal de publication */}
      {isOpen && (
        <PublishEdtModal
          events={activeEvents}
          currentDate={testWeekDate}
          onClose={() => setIsOpen(false)}
          onPublish={handlePublish}
        />
      )}
    </div>
  );
};

export default TestPublishModal;
