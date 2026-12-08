import { useEffect, useState } from "react";
import { Loader } from "./spin/Spinner";
import {
  FiEdit2,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiUsers,
  FiMail,
  FiCalendar,
  FiX,
  FiPower,
  FiRefreshCw,
} from "react-icons/fi";
import api from "../hooks/api";
import UserForm from "./forms/user-form";
import Swal from "sweetalert2";

const swalTheme = {
  backdrop: "rgba(25, 37, 108, 0.35)",
  confirmButtonColor: "#19256c",
};

const emptyUserForm = {
  id: "",
  username: "",
  nom: "",
  prenom: "",
  email: "",
  role: "",
};

const Users = () => {
  const [loading, setLoading] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [searchField, setSearchField] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [userdata, setUserdata] = useState(emptyUserForm);
  const [isEdit, setIsEdit] = useState(false);
  const [enseignants, setEnseignants] = useState([]);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const loadTeacher = () => {
    api
      .get("user/teacher")
      .then((rep) => {
        setEnseignants(rep.data);
      })
      .catch(() => {
        setEnseignants([]);
      });
  };

  const fetchUsers = () => {
    setLoading(true);
    api
      .get("user/all")
      .then((rep) => {
        setUsersList(rep.data);
      })
      .catch(() => {
        setUsersList([]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchUsers();
    loadTeacher();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setUserdata((prev) => ({ ...prev, [name]: value }));
  };

  const openAddModal = () => {
    setIsEdit(false);
    setUserdata(emptyUserForm);
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    api
      .post("user/create", userdata)
      .then(() => {
        setShowModal(false);
        setUserdata(emptyUserForm);
        Swal.fire({
          ...swalTheme,
          title: "Succès",
          text: "Utilisateur créé avec succès.",
          icon: "success",
          confirmButtonText: "OK",
        });
        fetchUsers();
        loadTeacher();
      })
      .catch((err) => {
        console.error("Erreur lors de la création de l'utilisateur:", err);
        Swal.fire({
          ...swalTheme,
          title: "Erreur",
          text: "Une erreur est survenue lors de la création de l'utilisateur.",
          icon: "error",
          confirmButtonText: "OK",
        });
      });
  };

  // Active ou désactive un compte utilisateur
  const handleToggleStatus = (u) => {
    const isActive = u.status === "Actif";
    const nextActive = !isActive;
    setActionLoadingId(u.id);
    api
      .put(`user/${u.id}/status`, { active: nextActive })
      .then(() => {
        setUsersList((prev) =>
          prev.map((item) =>
            item.id === u.id
              ? { ...item, status: nextActive ? "Actif" : "Inactif" }
              : item,
          ),
        );
        Swal.fire({
          ...swalTheme,
          title: nextActive ? "Compte activé" : "Compte désactivé",
          text: nextActive
            ? "Le compte utilisateur a été activé."
            : "Le compte utilisateur a été désactivé.",
          icon: "success",
          confirmButtonText: "OK",
        });
      })
      .catch((err) => {
        console.error("Erreur lors du changement de statut:", err);
        Swal.fire({
          ...swalTheme,
          title: "Erreur",
          text: "Impossible de modifier le statut du compte.",
          icon: "error",
          confirmButtonText: "OK",
        });
      })
      .finally(() => setActionLoadingId(null));
  };

  // Supprime un compte utilisateur (soft delete)
  const handleDelete = (u) => {
    const isTeacher = (u.role || "").toLowerCase().includes("enseignant");
    Swal.fire({
      backdrop: swalTheme.backdrop,
      title: "Supprimer le compte",
      text: `Voulez-vous supprimer le compte de ${
        `${u.prenom || ""} ${u.nom || ""}`.trim() ||
        u.email ||
        "cet utilisateur"
      } ?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Supprimer",
      cancelButtonText: "Annuler",
    }).then((result) => {
      if (!result.isConfirmed) return;
      setActionLoadingId(u.id);
      api
        .delete(isTeacher ? `user/teacher/${u.id}` : `user/${u.id}`)
        .then(() => {
          setUsersList((prev) => prev.filter((item) => item.id !== u.id));
          Swal.fire({
            ...swalTheme,
            title: "Compte supprimé",
            text: "Le compte utilisateur a été supprimé.",
            icon: "success",
            confirmButtonText: "OK",
          });
        })
        .catch((err) => {
          console.error("Erreur lors de la suppression du compte:", err);
          Swal.fire({
            ...swalTheme,
            title: "Erreur",
            text: "Impossible de supprimer le compte.",
            icon: "error",
            confirmButtonText: "OK",
          });
        })
        .finally(() => setActionLoadingId(null));
    });
  };

  // Filtrage dynamique des utilisateurs selon la recherche
  const filteredUsers = usersList.filter((u) => {
    const term = searchField.toLowerCase();
    const fullName = `${u.nom || ""} ${u.prenom || ""}`.toLowerCase();
    const email = (u.email || "").toLowerCase();
    const role = (u.role || "").toLowerCase();
    const username = (u.username || "").toLowerCase();
    return (
      fullName.includes(term) ||
      email.includes(term) ||
      role.includes(term) ||
      username.includes(term)
    );
  });

  const getRoleBadgeStyle = (role) => {
    const normalized = (role || "").toLowerCase();
    if (normalized.includes("admin")) {
      return {
        backgroundColor: "rgba(222, 164, 0, 0.14)",
        color: "#19256c",
        borderColor: "rgba(222, 164, 0, 0.45)",
      };
    }
    if (normalized.includes("secr")) {
      return {
        backgroundColor: "#f5f7fc",
        color: "#19256c",
        borderColor: "#cbd5e1",
      };
    }
    return {
      backgroundColor: "#f8fafc",
      color: "#475569",
      borderColor: "#e2e8f0",
    };
  };

  const getStatusMeta = (status) => {
    if (status === "Actif") {
      return {
        label: "Actif",
        badgeClass:
          "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
        dotClass: "bg-emerald-500",
      };
    }
    if (status === "Inactif") {
      return {
        label: "Inactif",
        badgeClass: "bg-rose-50 text-rose-700 border border-rose-200/80",
        dotClass: "bg-rose-500",
      };
    }
    return {
      label: status || "En attente",
      badgeStyle: {
        backgroundColor: "rgba(222, 164, 0, 0.14)",
        color: "#926b00",
        borderColor: "rgba(222, 164, 0, 0.4)",
      },
      dotStyle: { backgroundColor: "#dea400" },
    };
  };

  return (
    <div
      style={{ backgroundColor: "#f5f7fc" }}
      className="users-container min-h-screen p-5 sm:p-6 md:p-8 font-sans"
    >
      {/* En-tête avec titre, barre de recherche et bouton d'ajout */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderColor: "#e2e8f0",
          borderBottomColor: "#19256c",
        }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-6 rounded-2xl shadow-sm border border-b-2 mb-6"
      >
        <div className="flex items-start sm:items-center gap-4">
          <div
            style={{ backgroundColor: "#19256c", color: "#ffffff" }}
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs"
          >
            <FiUsers style={{ color: "#dea400" }} className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                style={{ color: "#19256c" }}
                className="text-xl sm:text-2xl font-bold tracking-tight"
              >
                Gestion des utilisateurs
              </h2>
              <span
                style={{
                  backgroundColor: "#f5f7fc",
                  color: "#19256c",
                  borderColor: "#e2e8f0",
                }}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border"
              >
                {loading
                  ? "…"
                  : `${filteredUsers.length} ${
                      filteredUsers.length > 1 ? "utilisateurs" : "utilisateur"
                    }`}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Gérez les comptes, les rôles et les accès des utilisateurs du
              système.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Barre de recherche */}
          <div className="relative w-full sm:w-72">
            <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none text-slate-400">
              <FiSearch className="w-4 h-4" />
            </div>
            <input
              type="search"
              value={searchField}
              onChange={(e) => setSearchField(e.target.value)}
              style={{
                backgroundColor: "#f5f7fc",
                borderColor: "#e2e8f0",
                color: "#19256c",
              }}
              className="w-full border hover:bg-white focus:bg-white ps-10 pe-9 py-2.5 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19256c]/15 focus:border-[#19256c] transition-all placeholder-slate-400"
              placeholder="Nom, email, rôle..."
            />
            {searchField && (
              <button
                type="button"
                onClick={() => setSearchField("")}
                className="absolute inset-y-0 end-0 flex items-center pe-3 text-slate-400 hover:text-[#19256c] cursor-pointer"
                title="Effacer la recherche"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Bouton Nouvel utilisateur */}
          <button
            type="button"
            onClick={openAddModal}
            style={{ backgroundColor: "#19256c", color: "#ffffff" }}
            className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl hover:opacity-95 px-4 py-2.5 text-sm font-semibold shadow-md shadow-[#19256c]/15 transition-all active:scale-[0.98] cursor-pointer shrink-0"
          >
            <FiPlus style={{ color: "#dea400" }} className="w-4 h-4" />
            <span>Nouvel utilisateur</span>
          </button>
        </div>
      </div>

      {showModal && (
        <UserForm
          data={userdata}
          setShowModal={setShowModal}
          handleChange={handleChange}
          handleSubmit={handleSubmit}
          enseignants={enseignants}
          isEdit={isEdit}
        />
      )}

      {/* Tableau des utilisateurs */}
      <div
        style={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0" }}
        className="rounded-2xl shadow-sm border overflow-hidden"
      >
        <div className="overflow-x-auto">
          <div className="max-h-[700px] overflow-y-auto">
            <table className="min-w-full text-left border-collapse">
              <thead
                style={{
                  backgroundColor: "#f5f7fc",
                  color: "#19256c",
                  borderColor: "#e2e8f0",
                }}
                className="font-bold text-[11px] uppercase tracking-wider sticky top-0 z-10 border-b"
              >
                <tr>
                  <th className="px-6 py-3.5">Utilisateur</th>
                  <th className="px-6 py-3.5">Création</th>
                  <th className="px-6 py-3.5">Statut</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-20 text-center">
                      <Loader size="lg" color="blue" />
                    </td>
                  </tr>
                ) : filteredUsers.length > 0 ? (
                  filteredUsers.map((u, index) => {
                    const isActive = u.status === "Actif";
                    const statusMeta = getStatusMeta(u.status);
                    const displayName =
                      `${u.prenom || ""} ${u.nom || ""}`.trim() || "U";

                    return (
                      <tr
                        key={u.id || index}
                        className="hover:bg-[#f5f7fc]/80 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3.5">
                            <img
                              style={{ borderColor: "#e2e8f0" }}
                              className="h-11 w-11 rounded-xl object-cover border bg-[#f5f7fc] shrink-0"
                              src={
                                u.photo ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                  displayName,
                                )}&background=19256c&color=dea400&bold=true`
                              }
                              alt={displayName}
                            />
                            <div>
                              <div
                                style={{ color: "#19256c" }}
                                className="font-bold leading-snug"
                              >
                                <span className="uppercase">{u.nom || ""}</span>{" "}
                                <span className="font-medium capitalize text-slate-700">
                                  {u.prenom || ""}
                                </span>
                              </div>
                              <div className="mt-1 flex items-center gap-2">
                                <span
                                  style={getRoleBadgeStyle(u.role)}
                                  className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-md border"
                                >
                                  {u.role || "Enseignant"}
                                </span>
                                {u.username && (
                                  <span className="text-xs text-slate-400">
                                    @{u.username}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-slate-500 font-medium text-xs">
                          <span className="inline-flex items-center gap-1.5">
                            <FiCalendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{u.creation || "N/A"}</span>
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            style={statusMeta.badgeStyle}
                            className={`px-2.5 py-1 inline-flex items-center gap-1.5 text-xs font-semibold rounded-full ${
                              statusMeta.badgeClass || "border"
                            }`}
                          >
                            <span
                              style={statusMeta.dotStyle}
                              className={`w-1.5 h-1.5 rounded-full ${
                                statusMeta.dotClass || ""
                              }`}
                            />
                            {statusMeta.label}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-xs font-medium">
                          {u.email ? (
                            <a
                              href={`mailto:${u.email}`}
                              style={{ color: "#19256c" }}
                              className="inline-flex items-center gap-1.5 hover:underline"
                            >
                              <FiMail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{u.email}</span>
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-slate-400 italic">
                              <FiMail className="w-3.5 h-3.5 shrink-0" />
                              <span>Non renseigné</span>
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-end">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              title="Modifier"
                              className="p-2 rounded-lg text-slate-500 hover:bg-[#f5f7fc] hover:text-[#19256c] transition-colors cursor-pointer"
                            >
                              <FiEdit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title={
                                isActive
                                  ? "Désactiver le compte"
                                  : "Activer le compte"
                              }
                              disabled={actionLoadingId === u.id}
                              onClick={() => handleToggleStatus(u)}
                              className={`p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                                isActive
                                  ? "text-amber-600 hover:bg-amber-50"
                                  : "text-emerald-600 hover:bg-emerald-50"
                              }`}
                            >
                              {actionLoadingId === u.id ? (
                                <FiRefreshCw className="w-4 h-4 animate-spin" />
                              ) : (
                                <FiPower className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Supprimer"
                              disabled={actionLoadingId === u.id}
                              onClick={() => handleDelete(u)}
                              className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center py-16 px-4">
                      <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                        <FiSearch className="w-8 h-8 text-slate-300" />
                        <p className="text-sm font-medium text-slate-500 italic">
                          Aucun utilisateur trouvé.
                        </p>
                        {searchField && (
                          <button
                            type="button"
                            onClick={() => setSearchField("")}
                            style={{ color: "#19256c" }}
                            className="mt-1 text-xs font-semibold hover:underline cursor-pointer"
                          >
                            Réinitialiser la recherche
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Users;
