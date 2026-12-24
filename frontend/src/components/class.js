import React, { useState, useEffect } from "react";
import { FiPlus, FiSearch, FiMapPin, FiUsers, FiX } from "react-icons/fi";
import { FaEdit, FaTrashAlt, FaDoorOpen } from "react-icons/fa";
import ClassForm from "./forms/class-form";
import AlertInfo from "./notification/alert";
import Confirm from "./notification/confirm";
import api from "../hooks/api";
import { Loader } from "./spin/Spinner";
import { can } from "../hooks/permission";
import { toast } from "sonner";

const emptyForm = {
  id: "",
  nomsalle: "",
  typesalle: "",
  capacite: "",
  localisation: "",
};

const ClassRoom = () => {
  const [salles, setSalles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filtered, setFiltered] = useState([]);

  const [formData, setFormData] = useState(emptyForm);

  const loadData = () => {
    setLoading(true);
    api
      .get("/salle")
      .then((res) => {
        setSalles(res.data);
        setFiltered(res.data);
      })
      .catch((err) => console.error("Erreur de chargement:", err.message))
      .finally(() => {
        setTimeout(() => {
          setLoading(false);
        }, 800);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  const [showModal, setShowModal] = useState(false);
  const [showModalEdit, setShowModalEdit] = useState(false);
  const [searchfield, setSearchfield] = useState("");

  const [alert, setAlert] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const openModal = () => {
    setFormData(emptyForm);
    setShowModal(true);
  };

  const openModalEdit = (sl) => {
    setFormData({
      id: sl.idsalle,
      nomsalle: sl.nomsalle,
      typesalle: sl.typesalle,
      capacite: sl.capacite,
      localisation: sl.localisation,
    });
    setShowModalEdit(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    api
      .post("/salle", formData)
      .then(() => {
        loadData();
        setFormData(emptyForm);
        toast.success("Succès", { description: "Données enregistrées avec succès." });
      })
      .catch((err) => {
        console.error("Erreur d'envoi:", err.message);
        toast.error("Erreur", { description: err?.response?.data ||
            "Une erreur est survenue lors de l'enregistrement." });
      });
    setShowModal(false);
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    if (!formData.id) {
      console.error("ID de la salle manquant pour la mise à jour");
      return;
    }
    api
      .put(`/salle/${formData.id}`, formData)
      .then(() => {
        loadData();
        setFormData(emptyForm);
        toast.success("Succès", { description: "Données modifiées avec succès." });
      })
      .catch((err) => console.error("Erreur d'envoi:", err.message));
    setShowModalEdit(false);
  };

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const askDelete = (id) => {
    setDeleteId(id);
    setConfirmDelete(true);
  };

  const handleDelete = () => {
    api
      .delete(`/salle/${deleteId}`)
      .then(() => {
        loadData();
        toast.success("Succès", { description: "Données supprimées avec succès." });
      })
      .catch((err) => {
        console.error("Erreur: ", err.message);
      })
      .finally(() => {
        setConfirmDelete(false);
        setDeleteId(null);
      });
  };

  // Filtrage réactif
  const filter = salles.filter((sl) =>
    (
      (sl.nomsalle || "") +
      " " +
      (sl.typesalle || "") +
      " " +
      (sl.capacite || "") +
      " " +
      (sl.localisation || "")
    )
      .toLowerCase()
      .includes(searchfield.toLowerCase()),
  );

  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    api
      .get("/user/profile")
      .then((rep) => {
        setUserRole(rep.data.userRole);
      })
      .catch(() => {
        setUserRole(null);
      });
  }, []);

  const canAdd = can(userRole === "Admin" ? "admin" : "secretary", "add");
  const canEdit = can(userRole === "Admin" ? "admin" : "secretary", "edit");

  const getTypeBadgeStyle = (type) => {
    const normalized = (type || "").toLowerCase();
    if (normalized.includes("amphi")) {
      return "bg-indigo-50 text-indigo-700 border border-indigo-200/80";
    }
    if (normalized.includes("labo") || normalized.includes("info")) {
      return "bg-emerald-50 text-emerald-700 border border-emerald-200/80";
    }
    return "bg-slate-100 text-slate-700 border border-slate-200/70";
  };

  return (
    <div className="classroom-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
      {showAlert && alert && (
        <AlertInfo alert={alert} setShowAlert={setShowAlert} />
      )}

      {confirmDelete && (
        <Confirm
          handleDelete={handleDelete}
          setConfirmDelete={setConfirmDelete}
        />
      )}

      {/* En-tête de la page */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-ift-white p-6 rounded-2xl shadow-xs border-b-2 border-ift-primary mb-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-ift-primary text-ift-white flex items-center justify-center shrink-0 shadow-xs">
            <FaDoorOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {userRole === "Admin"
                  ? "Gestion des salles"
                  : "Liste des salles"}
              </h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-ift-primary border border-indigo-100">
                {loading
                  ? "…"
                  : `${filter.length} ${filter.length > 1 ? "salles" : "salle"}`}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Consultez et gérez les amphithéâtres, salles de cours et
              laboratoires.
            </p>
          </div>
        </div>

        {/* Barre de recherche */}
        <div className="w-full lg:w-80">
          <div className="relative">
            <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none">
              <FiSearch className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="search"
              value={searchfield}
              onChange={(e) => setSearchfield(e.target.value)}
              className="w-full border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white py-2.5 ps-10 pe-9 text-sm text-slate-800 rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-ift-primary"
              placeholder="Nom, type, capacité, lieu..."
            />
            {searchfield && (
              <button
                type="button"
                onClick={() => setSearchfield("")}
                className="absolute inset-y-0 end-0 flex items-center pe-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Effacer la recherche"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bouton Nouveau */}
      {canAdd && (
        <div className="flex items-center justify-end mb-6">
          <button
            type="button"
            onClick={openModal}
            className="flex items-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Nouvelle salle</span>
          </button>
        </div>
      )}

      {showModal && (
        <ClassForm
          data={formData}
          handleChange={handleChange}
          handleSubmit={handleSubmit}
          isEdit={false}
          setShowModal={setShowModal}
        />
      )}

      {showModalEdit && (
        <ClassForm
          data={formData}
          handleChange={handleChange}
          handleSubmit={handleUpdate}
          isEdit={true}
          setShowModal={setShowModalEdit}
        />
      )}

      {/* Tableau moderne */}
      <div className="bg-ift-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-5 py-3.5 w-14">#</th>
                <th className="px-5 py-3.5">Nom de la salle</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Capacité</th>
                <th className="px-5 py-3.5">Localisation</th>
                {canEdit && <th className="px-5 py-3.5 text-end">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={canEdit ? 6 : 5} className="py-20 text-center">
                    <Loader />
                  </td>
                </tr>
              ) : filter.length > 0 ? (
                filter.map((sl, index) => (
                  <tr
                    key={sl.idsalle || index}
                    className="hover:bg-indigo-50/25 transition-colors group"
                  >
                    <td className="px-5 py-4 font-mono text-xs font-medium text-slate-400">
                      {String(index + 1).padStart(2, "0")}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-ift-primary shrink-0">
                          <FaDoorOpen className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-slate-900">
                          {sl.nomsalle || "N/A"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full ${getTypeBadgeStyle(
                          sl.typesalle,
                        )}`}
                      >
                        {sl.typesalle || "N/A"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800">
                        <FiUsers className="w-3.5 h-3.5 text-slate-500" />
                        {sl.capacite ? `${sl.capacite} places` : "N/A"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <FiMapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{sl.localisation || "N/A"}</span>
                      </span>
                    </td>
                    {canEdit && (
                      <td className="px-5 py-4 text-end">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModalEdit(sl)}
                            className="text-slate-500 hover:text-ift-primary p-2 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Modifier"
                          >
                            <FaEdit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => askDelete(sl.idsalle)}
                            className="text-slate-500 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Supprimer"
                          >
                            <FaTrashAlt className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={canEdit ? 6 : 5}
                    className="text-center py-16 px-4"
                  >
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                      <FiSearch className="w-8 h-8 text-slate-300" />
                      <p className="text-sm font-medium text-slate-500">
                        Aucune salle trouvée.
                      </p>
                      {searchfield && (
                        <button
                          type="button"
                          onClick={() => setSearchfield("")}
                          className="mt-1 text-xs font-semibold text-ift-primary hover:underline cursor-pointer"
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
  );
};

export default ClassRoom;
