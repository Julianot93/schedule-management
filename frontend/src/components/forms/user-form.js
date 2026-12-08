import { FiUserPlus, FiX, FiUsers, FiMail, FiUser } from "react-icons/fi";

const inputClass =
  "w-full mt-1 border border-[#e2e8f0] bg-[#f5f7fc]/50 hover:bg-white focus:bg-white px-3 py-2.5 text-sm text-[#19256c] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c] transition-all placeholder-slate-400";

const labelClass = "block text-xs font-semibold text-[#19256c] mb-1";

const UserForm = ({
  data,
  handleChange,
  handleSubmit,
  isEdit,
  enseignants,
  setShowModal,
}) => {
  const isTeacher = data && data.role === "Enseignant";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#19256c]/45 backdrop-blur-sm p-3 md:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-form-title"
    >
      <div className="bg-white w-full max-w-lg max-h-[92vh] rounded-2xl shadow-2xl border border-[#e2e8f0] overflow-hidden flex flex-col">
        {/* En-tête */}
        <div className="px-6 py-4 border-b border-[#e2e8f0] bg-white flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#19256c] text-[#dea400] flex items-center justify-center shrink-0">
              <FiUserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="user-form-title"
                className="text-lg font-bold text-[#19256c] leading-tight"
              >
                {isEdit ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
              </h2>
              <p className="text-xs text-[#64748b] mt-0.5">
                Renseignez les informations du compte à créer.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(false)}
            aria-label="Fermer"
            className="p-2 rounded-lg text-[#64748b] hover:text-[#19256c] hover:bg-[#f5f7fc] transition-colors"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Corps */}
        <form
          id="user-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-[#f5f7fc]/40"
        >
          {/* Rôle */}
          <div>
            <label className={labelClass}>Rôle</label>
            <select
              name="role"
              value={data.role}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="" disabled>
                Choisir un rôle
              </option>
              <option value="Responsable_planning">Responsable</option>
              <option value="Enseignant">Enseignant</option>
            </select>
          </div>

          {isTeacher ? (
            <div>
              <label className={labelClass}>
                <span className="inline-flex items-center gap-1.5">
                  <FiUsers className="w-3.5 h-3.5 text-[#64748b]" />
                  Enseignant
                </span>
              </label>
              <select
                name="id"
                value={data.id}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="" disabled>
                  Choisir un enseignant
                </option>
                {enseignants.length > 0 ? (
                  enseignants.map((m, index) => (
                    <option key={index} value={m.id}>
                      {m.nom} {m.prenom}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    Aucun enseignant disponible
                  </option>
                )}
              </select>
            </div>
          ) : (
            <>
              <div>
                <label className={labelClass}>
                  <span className="inline-flex items-center gap-1.5">
                    <FiUser className="w-3.5 h-3.5 text-[#64748b]" />
                    Nom
                  </span>
                </label>
                <input
                  type="text"
                  name="nom"
                  value={data.nom}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Nom de l'utilisateur"
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Prénom</label>
                <input
                  type="text"
                  name="prenom"
                  value={data.prenom}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Prénom de l'utilisateur"
                  required
                />
              </div>
              <div>
                <label className={labelClass}>
                  Nom d'utilisateur
                  <span className="ml-1 font-normal text-[#64748b]">
                    (optionnel)
                  </span>
                </label>
                <input
                  type="text"
                  name="username"
                  value={data.username}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="ex. j.dupont — laissé vide, l'utilisateur le choisira"
                />
              </div>
            </>
          )}

          <div>
            <label className={labelClass}>
              <span className="inline-flex items-center gap-1.5">
                <FiMail className="w-3.5 h-3.5 text-[#64748b]" />
                Email
              </span>
            </label>
            <input
              type="email"
              name="email"
              value={data.email}
              onChange={handleChange}
              className={inputClass}
              placeholder="prenom.nom@exemple.com"
              required
            />
          </div>
        </form>

        {/* Pied de page */}
        <div className="px-6 py-4 bg-white border-t border-[#e2e8f0] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setShowModal(false)}
            className="px-4 py-2.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-sm font-medium hover:bg-[#f5f7fc] transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit"
            form="user-form"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#19256c] hover:bg-[#19256c]/90 text-[#dea400] text-sm font-semibold transition-colors"
          >
            <FiUserPlus className="w-4 h-4" />
            {isEdit ? "Mettre à jour" : "Enregistrer"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserForm;