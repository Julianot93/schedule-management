import React, { useState, useEffect } from "react";
import {
  FiPlus,
  FiSearch,
  FiChevronDown,
  FiBookOpen,
  FiClock,
  FiAward,
  FiX,
  FiLayers,
} from "react-icons/fi";
import { FaEdit, FaTrashAlt } from "react-icons/fa";
import SubjectForm from "./forms/subject-form";
import Confirm from "./notification/confirm";
import AlertInfo from "./notification/alert";
import api from "../hooks/api";
import { Loader } from "./spin/Spinner";
import { can } from "../hooks/permission";
import { toast } from "sonner";

const emptyForm = {
  id: "",
  nomMat: "",
  nbH: 0,
  coeff: 0,
  enseignantId: "",
  mentionId: [],
  niveauId: [],
};

const Subject = () => {
  const [matieres, setMatieres] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});

  const loadSubject = () => {
    setLoading(true);
    api
      .get("/matiere")
      .then((res) => setMatieres(res.data))
      .catch((err) => {
        console.error("Erreur de chargement:", err);
        toast.error("Erreur", { description: "Une erreur est survenue lors du chargement des matières." });
      })
      .finally(() => {
        setTimeout(() => {
          setLoading(false);
        }, 1200);
      });
  };

  useEffect(() => {
    loadSubject();
  }, []);

  const [showModal, setShowModal] = useState(false);
  const [showModalEdit, setShowModalEdit] = useState(false);

  const [alert, setAlert] = useState("");
  const [showAlert, setShowAlert] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const [formData, setFormData] = useState(emptyForm);

  const [mentions, setMentions] = useState([]);
  const [niveaux, setNiveaux] = useState([]);
  const [enseignants, setEnseignants] = useState([]);
  const [searchfield, setSearchfield] = useState("");

  const loadData = () => {
    api.get("/mention").then((res) => setMentions(res.data));
    api.get("/niveau").then((res) => setNiveaux(res.data));
    api.get("/user/teacher").then((res) => {
      setEnseignants(res.data);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const teachersWithSubjects = enseignants
    .map((ens) => {
      const fullName = `${ens.nom || ""} ${ens.prenom || ""}`.trim();
      const assignedSubjects = matieres.filter((mt) =>
        mt.enseignants?.includes(fullName),
      );
      const totalHours = assignedSubjects.reduce(
        (acc, item) => acc + (Number(item.nbH) || 0),
        0,
      );
      const initials =
        `${ens.nom?.[0] || ""}${ens.prenom?.[0] || ""}`.toUpperCase();
      return {
        ...ens,
        fullName,
        initials,
        totalHours,
        subjects: assignedSubjects,
      };
    })
    .filter((ens) => {
      const q = searchfield.toLowerCase();
      const matchesSearch =
        ens.fullName.toLowerCase().includes(q) ||
        (ens.grade || "").toLowerCase().includes(q) ||
        ens.subjects.some((s) => (s.nomMat || "").toLowerCase().includes(q));
      return matchesSearch && ens.subjects.length > 0;
    });

  useEffect(() => {
    if (teachersWithSubjects.length > 0) {
      setExpandedRows({
        [teachersWithSubjects[0].id]: true,
      });
    } else {
      setExpandedRows({});
    }
  }, [matieres, enseignants, searchfield]);

  const toggleRow = (teacherId) => {
    setExpandedRows((prev) => ({
      ...prev,
      [teacherId]: !prev[teacherId],
    }));
  };

  const handleChange = (e) => {
    const { name, value, multiple, selectedOptions } = e.target;
    let finalValue;

    if (multiple) {
      finalValue = Array.from(selectedOptions, (option) =>
        parseInt(option.value, 10),
      );
    } else if (name === "nbH" || name === "coeff") {
      finalValue = parseInt(value, 10) || 0;
    } else {
      finalValue = value;
    }

    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const openModalAdd = () => {
    setFormData(emptyForm);
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    api
      .post("/matiere", formData)
      .then(() => {
        loadSubject();
        setFormData(emptyForm);
        toast.success("Succès", { description: "Données enregistrées avec succès." });
        setShowModal(false);
      })
      .catch((error) => {
        console.error("Erreur d'envoi des données: ", error.message);
        toast.error("Erreur", { description: error?.response?.data ||
            "Une erreur est survenue lors de l'enregistrement." });
      });
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    if (!formData.id) return;
    api
      .put(`/matiere/${formData.id}`, formData)
      .then(() => {
        loadSubject();
        setFormData(emptyForm);
        toast.success("Succès", { description: "Données modifiées avec succès." });
      })
      .catch((err) => console.error("Erreur d'envoi:", err.message));
    setShowModalEdit(false);
  };

  const openModalEdit = (sub) => {
    setFormData({
      id: sub.id,
      nomMat: sub.nomMat,
      nbH: sub.nbH,
      coeff: sub.coeff,
      enseignantId: sub.enseignantId || "",
      mentionId: sub.mentionId || [],
      niveauId: sub.niveauId || [],
    });
    setShowModalEdit(true);
  };

  const askDelete = (id) => {
    setDeleteId(id);
    setConfirmDelete(true);
  };

  const handleDelete = () => {
    api
      .delete(`/matiere/${deleteId}`)
      .then(() => {
        loadSubject();
        toast.success("Succès", { description: "Données supprimées avec succès." });
      })
      .catch((err) => console.error("Erreur: ", err.message))
      .finally(() => {
        setConfirmDelete(false);
        setDeleteId(null);
      });
  };

  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    api
      .get("/user/profile")
      .then((rep) => setUserRole(rep.data.userRole))
      .catch(() => setUserRole(null));
  }, []);

  const canAdd = can(userRole === "Admin" ? "admin" : "secretary", "add");
  const canEdit = can(userRole === "Admin" ? "admin" : "secretary", "edit");

  return (
    <div className="subject-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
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
            <FiBookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {userRole === "Admin"
                  ? "Gestion des matières"
                  : "Liste des matières"}
              </h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-ift-primary border border-indigo-100">
                {loading
                  ? "…"
                  : `${teachersWithSubjects.length} ${
                      teachersWithSubjects.length > 1
                        ? "enseignants"
                        : "enseignant"
                    }`}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Organisez et consultez les attributions de cours par enseignant.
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
              placeholder="Enseignant, matière, grade..."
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

      {/* Barre d'action */}
      {canAdd && (
        <div className="flex items-center justify-end mb-6">
          <button
            type="button"
            onClick={openModalAdd}
            className="flex items-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Nouvelle matière</span>
          </button>
        </div>
      )}

      {showModal && (
        <SubjectForm
          data={formData}
          handleChange={handleChange}
          handleSubmit={handleSubmit}
          isEdit={false}
          mentions={mentions}
          niveaux={niveaux}
          enseignants={enseignants}
          setShowModal={setShowModal}
        />
      )}

      {showModalEdit && (
        <SubjectForm
          data={formData}
          handleChange={handleChange}
          handleSubmit={handleUpdate}
          isEdit={true}
          mentions={mentions}
          niveaux={niveaux}
          enseignants={enseignants}
          setShowModal={setShowModalEdit}
        />
      )}

      {/* Affichage fluide des matières par enseignant */}
      <div className="space-y-3.5">
        {loading ? (
          <div className="flex justify-center items-center py-24 bg-ift-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <Loader />
          </div>
        ) : teachersWithSubjects.length > 0 ? (
          teachersWithSubjects.map((teacher) => {
            const isOpen = !!expandedRows[teacher.id];
            return (
              <div
                key={teacher.id}
                className={`bg-ift-white rounded-2xl border transition-all duration-300 ${
                  isOpen
                    ? "border-ift-primary/35 shadow-sm"
                    : "border-slate-200/80 shadow-2xs hover:border-slate-300"
                }`}
              >
                {/* En-tête cliquable de l'enseignant */}
                <button
                  type="button"
                  onClick={() => toggleRow(teacher.id)}
                  aria-expanded={isOpen}
                  className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 sm:px-6 text-left rounded-2xl hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm tracking-wide shrink-0 transition-colors ${
                        isOpen
                          ? "bg-ift-primary text-ift-white"
                          : "bg-indigo-50 text-ift-primary border border-indigo-100"
                      }`}
                    >
                      {teacher.initials || "PR"}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-base truncate">
                        {teacher.fullName}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                        {teacher.grade || "Grade non spécifié"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/60">
                        <FiClock className="w-3.5 h-3.5 text-slate-400" />
                        {teacher.totalHours}h
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-ift-primary border border-indigo-100">
                        <FiBookOpen className="w-3.5 h-3.5" />
                        {teacher.subjects.length}{" "}
                        {teacher.subjects.length > 1 ? "matières" : "matière"}
                      </span>
                    </div>

                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform duration-300 ${
                        isOpen
                          ? "rotate-180 bg-indigo-50 text-ift-primary"
                          : "text-slate-400"
                      }`}
                    >
                      <FiChevronDown className="w-4 h-4" />
                    </span>
                  </div>
                </button>

                {/* Transition fluide du contenu */}
                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-5 pb-5 pt-2 sm:px-6 sm:pb-6 border-t border-slate-100">
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pt-3">
                        {teacher.subjects.map((mat) => (
                          <div
                            key={mat.id}
                            className="relative rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-ift-white p-4 flex flex-col justify-between gap-3.5 transition-all duration-200 hover:border-indigo-200 hover:shadow-xs group"
                          >
                            {/* Titre + actions */}
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-semibold text-slate-900 text-sm sm:text-[15px] leading-snug group-hover:text-ift-primary transition-colors">
                                {mat.nomMat}
                              </h4>

                              {canEdit && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openModalEdit(mat);
                                    }}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-ift-primary hover:bg-indigo-50 transition-colors cursor-pointer"
                                    title="Modifier"
                                  >
                                    <FaEdit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      askDelete(mat.id);
                                    }}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                    title="Supprimer"
                                  >
                                    <FaTrashAlt className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Volume horaire et coefficient */}
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200/60">
                                <FiClock className="w-3 h-3" />
                                {mat.nbH}h
                              </span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
                                <FiAward className="w-3 h-3" />
                                Coeff {mat.coeff}
                              </span>
                            </div>

                            {/* Mentions et niveaux */}
                            <div className="pt-3 border-t border-slate-200/60 flex items-start gap-2 text-xs">
                              <FiLayers className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                              {mat.mention?.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {mat.mention.map((m, i) => (
                                    <span
                                      key={i}
                                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-ift-white border border-slate-200/80 font-medium text-slate-700"
                                    >
                                      {m}
                                      {mat.niveau?.length > 0
                                        ? ` · ${mat.niveau.join(", ")}`
                                        : ""}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-slate-400 italic">
                                  Aucune classe assignée
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-16 px-4 bg-ift-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
              <FiSearch className="w-8 h-8 text-slate-300" />
              <p className="text-sm font-medium text-slate-500">
                Aucun enseignant ou matière correspondant n&apos;a été trouvé.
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
          </div>
        )}
      </div>
    </div>
  );
};

export default Subject;
