import React, { useState, useEffect } from "react";
import {
  FiPlus,
  FiSearch,
  FiMail,
  FiPhone,
  FiMapPin,
  FiUser,
  FiX,
} from "react-icons/fi";
import {
  FaDownload,
  FaEdit,
  FaFileExport,
  FaFileImport,
  FaFilePdf,
  FaFileExcel,
  FaUpload,
  FaTrashAlt,
  FaChalkboardTeacher,
} from "react-icons/fa";
import TeacherForm from "./forms/teacher-form";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Menu,
  MenuItem,
} from "@mui/material";
import Papa from "papaparse";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import AlertInfo from "./notification/alert";
import Confirm from "./notification/confirm";
import api from "../hooks/api";
import { Loader } from "./spin/Spinner";
import Swal from "sweetalert2";
import { can } from "../hooks/permission";

const emptyForm = {
  id: "",
  nom: "",
  prenom: "",
  adresse: "",
  phone: "",
  genre: "",
  grade: "",
  email: "",
};

const Teacher = () => {
  const [enseignant, setEnseignant] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  const loadData = () => {
    setLoading(true);
    api
      .get("/user/teacher")
      .then((res) => {
        setEnseignant(res.data);
        setFiltered(res.data);
      })
      .catch((err) => console.error("Erreur de chargement:", err.message))
      .finally(() => {
        setTimeout(() => {
          setLoading(false);
        }, 1200);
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

  const openModalEdit = (ens) => {
    setFormData({
      id: ens.id,
      nom: ens.nom,
      prenom: ens.prenom,
      adresse: ens.adresse,
      phone: ens.phone,
      genre: ens.genre,
      grade: ens.grade,
      email: ens.email,
    });
    setShowModalEdit(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    api
      .post("/user/add/teacher", formData)
      .then(() => {
        loadData();
        setFormData(emptyForm);
        Swal.fire({
          title: "Succès",
          text: "Données enregistrées avec succès.",
          icon: "success",
          confirmButtonText: "OK",
        });
      })
      .catch((err) =>
        Swal.fire({
          title: "Erreur",
          text:
            err?.response?.data ||
            "Une erreur est survenue lors de l'enregistrement.",
          icon: "error",
          confirmButtonText: "OK",
        }),
      );

    setShowModal(false);
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    if (!formData.id) return;
    api
      .put(`/user/teacher/${formData.id}`, formData)
      .then(() => {
        loadData();
        setFormData(emptyForm);
        Swal.fire({
          title: "Succès",
          text: "Données modifiées avec succès.",
          icon: "success",
          confirmButtonText: "OK",
        });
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
      .delete(`/user/teacher/${deleteId}`)
      .then(() => {
        loadData();
        Swal.fire({
          title: "Succès",
          text: "Données supprimées avec succès.",
          icon: "success",
          confirmButtonText: "OK",
        });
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
  const filter = enseignant.filter((ens) =>
    (
      (ens.nom || "") +
      " " +
      (ens.prenom || "") +
      " " +
      (ens.adresse || "") +
      " " +
      (ens.grade || "") +
      " " +
      (ens.phone || "") +
      " " +
      (ens.genre || "") +
      " " +
      (ens.email || "")
    )
      .toLowerCase()
      .includes(searchfield.toLowerCase()),
  );

  const openModal = () => {
    setFormData(emptyForm);
    setShowModal(true);
  };

  const ExportExcel = () => {
    if (enseignant.length > 0) {
      const ws = XLSX.utils.json_to_sheet(enseignant);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Enseignant");
      XLSX.writeFile(wb, "enseignants.xlsx");
    }
    handleCloseExportMenu();
  };

  const ExportPDF = () => {
    const doc = new jsPDF();
    const colonnes = ["NOM", "PRENOM", "GENRE", "GRADE", "TELEPHONE"];
    if (enseignant.length > 0) {
      const ligne = enseignant.map((item) => [
        (item.nom || "").toUpperCase(),
        item.prenom || "",
        item.genre || "",
        item.grade || "",
        item.phone || "",
      ]);

      doc.text("Liste des enseignants", 15, 10);
      doc.autoTable({
        head: [colonnes],
        body: ligne,
        startY: 20,
      });

      doc.save("liste_enseignants.pdf");
    }
    handleCloseExportMenu();
  };

  const [anchorElImport, setAnchorElImport] = useState(null);
  const openImportMenu = Boolean(anchorElImport);
  const [anchorElExport, setAnchorElExport] = useState(null);
  const openExportMenu = Boolean(anchorElExport);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleOpenImportMenu = (event) =>
    setAnchorElImport(event.currentTarget);
  const handleOpenExportMenu = (event) =>
    setAnchorElExport(event.currentTarget);
  const handleCloseImportMenu = () => setAnchorElImport(null);
  const handleCloseExportMenu = () => setAnchorElExport(null);

  const downloadCsvTemplate = () => {
    const headers = ["nom", "prenom", "genre", "adresse", "telephone", "grade"];
    const exampleRow = [
      "RAKOTOARIJAONA",
      "Mahafaly Germain",
      "Masculin",
      "Tanambao",
      "0345896612",
      "Professeur Titulaire",
    ];
    const csvContent = [headers.join(","), exampleRow.join(",")].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, "template_enseignants.csv");
    handleCloseImportMenu();
  };

  const handleImportCsv = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImporting(true);
    setProgress(0);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: ",",
      encoding: "UTF-8",
      complete: (results) => {
        const data = results.data;
        if (data.length === 0) {
          setImporting(false);
          alert("Le fichier CSV est vide ou mal formaté !");
          return;
        }

        let current = 0;
        const interval = setInterval(() => {
          if (current < 70) {
            current += 5;
            setProgress(current);
          }
        }, 100);

        api
          .post("/user/teacher/import", data)
          .then(() => {
            clearInterval(interval);
            const finishInterval = setInterval(() => {
              if (current < 100) {
                current += 5;
                setProgress(current);
              } else {
                clearInterval(finishInterval);
                setImporting(false);
                loadData();
                Swal.fire({
                  title: "Importation terminée !",
                  text: "Les données ont été importées avec succès.",
                  icon: "success",
                });
              }
            }, 100);
          })
          .catch(() => {
            clearInterval(interval);
            setImporting(false);
            Swal.fire({
              title: "Erreur d'importation",
              text: "Une erreur est survenue lors de l'importation des données.",
              icon: "error",
            });
          });
      },
      error: () => {
        setImporting(false);
        setProgress(0);
        alert("Erreur lors de l'import CSV");
      },
    });

    e.target.value = "";
    handleCloseImportMenu();
  };

  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    api
      .get("/user/profile")
      .then((rep) => setUserRole(rep.data.userRole))
      .catch(() => setUserRole(null));
  }, []);

  const canEdit = can(userRole === "Admin" ? "admin" : "secretary", "edit");

  const getGenreBadgeStyle = (genre) => {
    const normalized = (genre || "").toLowerCase();
    if (normalized.startsWith("m")) {
      return "bg-sky-50 text-sky-700 border border-sky-200/80";
    }
    if (normalized.startsWith("f")) {
      return "bg-pink-50 text-pink-700 border border-pink-200/80";
    }
    return "bg-slate-100 text-slate-600 border border-slate-200/70";
  };

  return (
    <div className="teacher-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
      {showAlert && alert && (
        <AlertInfo alert={alert} setShowAlert={setShowAlert} />
      )}

      {/* Modale de progression d'import CSV */}
      <Dialog
        open={importing}
        maxWidth="xs"
        fullWidth
        PaperProps={{ className: "rounded-2xl p-4 shadow-xl" }}
      >
        <DialogTitle className="text-center font-bold text-slate-800">
          Importation en cours…
        </DialogTitle>
        <DialogContent className="space-y-4">
          <p className="text-sm text-slate-500 text-center">
            Veuillez patienter pendant l’analyse du fichier CSV.
          </p>
          <LinearProgress
            variant="determinate"
            value={progress}
            className="h-2.5 rounded-full"
          />
          <p className="text-center text-sm font-semibold text-ift-primary">
            {progress} %
          </p>
        </DialogContent>
      </Dialog>

      {/* En-tête de la page */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-ift-white p-6 rounded-2xl shadow-xs border-b-2 border-ift-primary mb-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-ift-primary text-ift-white flex items-center justify-center shrink-0 shadow-xs">
            <FaChalkboardTeacher className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {userRole === "Admin"
                  ? "Gestion des enseignants"
                  : "Liste des enseignants"}
              </h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-ift-primary border border-indigo-100">
                {loading
                  ? "…"
                  : `${filter.length} ${filter.length > 1 ? "enseignants" : "enseignant"}`}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Consultez, gérez et exportez les dossiers du corps enseignant.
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
              placeholder="Nom, grade, contact, adresse..."
            />
            {searchfield && (
              <button
                type="button"
                onClick={() => setSearchfield("")}
                className="absolute inset-y-0 end-0 flex items-center pe-3 text-slate-400 hover:text-slate-600"
                title="Effacer la recherche"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Barre d'outils secondaire (Export / Import / Ajout) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Bouton Export */}
          <div className="relative">
            <button
              type="button"
              onClick={handleOpenExportMenu}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-ift-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:bg-slate-50 hover:border-slate-300 cursor-pointer"
            >
              <FaFileExport className="w-3.5 h-3.5 text-ift-primary" />
              <span>Exporter</span>
            </button>
            <Menu
              anchorEl={anchorElExport}
              open={openExportMenu}
              onClose={handleCloseExportMenu}
              PaperProps={{
                className:
                  "rounded-xl shadow-lg border border-slate-100 mt-1.5 min-w-[160px]",
              }}
            >
              <MenuItem
                onClick={ExportPDF}
                className="flex items-center gap-2.5 text-sm py-2.5 px-4"
              >
                <FaFilePdf className="w-4 h-4 text-rose-500" /> Format PDF
              </MenuItem>
              <MenuItem
                onClick={ExportExcel}
                className="flex items-center gap-2.5 text-sm py-2.5 px-4"
              >
                <FaFileExcel className="w-4 h-4 text-emerald-600" /> Format
                Excel
              </MenuItem>
            </Menu>
          </div>

          {/* Bouton Import */}
          {can(userRole === "Admin" ? "admin" : "secretary", "import") && (
            <div className="relative">
              <button
                type="button"
                onClick={handleOpenImportMenu}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-ift-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:bg-slate-50 hover:border-slate-300 cursor-pointer"
              >
                <FaFileImport className="w-3.5 h-3.5 text-ift-primary" />
                <span>Importer</span>
              </button>
              <Menu
                anchorEl={anchorElImport}
                open={openImportMenu}
                onClose={handleCloseImportMenu}
                PaperProps={{
                  className:
                    "rounded-xl shadow-lg border border-slate-100 mt-1.5 min-w-[210px]",
                }}
              >
                <MenuItem className="text-sm py-2.5 px-4">
                  <label className="flex items-center gap-2.5 cursor-pointer w-full">
                    <FaUpload className="w-3.5 h-3.5 text-indigo-600" />
                    Importer un fichier CSV
                    <input
                      type="file"
                      accept=".csv"
                      hidden
                      onChange={handleImportCsv}
                    />
                  </label>
                </MenuItem>
                <MenuItem
                  onClick={downloadCsvTemplate}
                  className="flex items-center gap-2.5 text-sm py-2.5 px-4"
                >
                  <FaDownload className="w-3.5 h-3.5 text-slate-500" />{" "}
                  Télécharger le modèle CSV
                </MenuItem>
              </Menu>
            </div>
          )}
        </div>

        {/* Bouton Nouveau */}
        {can(userRole === "Admin" ? "admin" : "secretary", "add") && (
          <button
            type="button"
            onClick={openModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Nouveau enseignant</span>
          </button>
        )}
      </div>

      {showModal && (
        <TeacherForm
          data={formData}
          handleChange={handleChange}
          handleSubmit={handleSubmit}
          isEdit={false}
          setShowModal={setShowModal}
        />
      )}

      {showModalEdit && (
        <TeacherForm
          data={formData}
          handleChange={handleChange}
          handleSubmit={handleUpdate}
          isEdit={true}
          setShowModal={setShowModalEdit}
        />
      )}

      {confirmDelete && (
        <Confirm
          handleDelete={handleDelete}
          setConfirmDelete={setConfirmDelete}
        />
      )}

      {/* Tableau moderne */}
      <div className="bg-ift-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <th className="px-5 py-3.5 w-14">#</th>
                <th className="px-5 py-3.5">Matricule</th>
                <th className="px-5 py-3.5">Enseignant</th>
                <th className="px-5 py-3.5">Genre</th>
                <th className="px-5 py-3.5">Grade</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Statut activation</th>
                <th className="px-5 py-3.5">Date activation</th>
                <th className="px-5 py-3.5">Adresse</th>
                {canEdit && <th className="px-5 py-3.5 text-end">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={canEdit ? 10 : 9} className="py-20 text-center">
                    <Loader />
                  </td>
                </tr>
              ) : filter.length > 0 ? (
                filter.map((ens, index) => {
                  const initials =
                    `${ens.nom?.[0] || ""}${ens.prenom?.[0] || ""}`.toUpperCase();
                  const getActivationBadgeStyle = (status) => {
                    switch (status) {
                      case "ACTIVATED":
                        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
                      case "PENDING":
                        return "bg-amber-50 text-amber-700 border border-amber-200";
                      case "SUSPENDED":
                        return "bg-rose-50 text-rose-700 border border-rose-200";
                      default:
                        return "bg-slate-50 text-slate-700 border border-slate-200";
                    }
                  };
                  return (
                    <tr
                      key={ens.id || index}
                      className="hover:bg-indigo-50/25 transition-colors group"
                    >
                      <td className="px-5 py-4 font-mono text-xs font-medium text-slate-400">
                        {String(index + 1).padStart(2, "0")}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-medium text-slate-600">
                        {ens.matricule || "N/A"}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-ift-primary font-bold text-xs tracking-wide shrink-0">
                            {initials || <FiUser className="w-4 h-4" />}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 uppercase leading-snug">
                              {ens.nom}{" "}
                              <span className="font-medium capitalize text-slate-700">
                                {ens.prenom}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full ${getGenreBadgeStyle(
                            ens.genre,
                          )}`}
                        >
                          {ens.genre || "N/A"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {ens.grade ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800">
                            {ens.grade}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            Non défini
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1">
                          {ens.phone ? (
                            <a
                              href={`tel:${ens.phone}`}
                              className="inline-flex items-center gap-1.5 text-xs text-slate-700 hover:text-ift-primary font-medium w-fit"
                            >
                              <FiPhone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{ens.phone}</span>
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                              <FiPhone className="w-3.5 h-3.5 shrink-0" />
                              <span>N/A</span>
                            </span>
                          )}
                          {ens.email ? (
                            <a
                              href={`mailto:${ens.email}`}
                              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-ift-primary w-fit"
                            >
                              <FiMail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[200px]">
                                {ens.email}
                              </span>
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 italic">
                              <FiMail className="w-3.5 h-3.5 shrink-0" />
                              <span>Aucun email</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full border ${getActivationBadgeStyle(ens.activationStatus)}`}>
                          {ens.activationStatus || "PENDING"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {ens.activationDate ? (
                          <span className="text-xs">
                            {new Date(ens.activationDate).toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Non activé</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <FiMapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{ens.adresse || "N/A"}</span>
                        </span>
                      </td>
                      {canEdit && (
                        <td className="px-5 py-4 text-end">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openModalEdit(ens)}
                              className="text-slate-500 hover:text-ift-primary p-2 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                              title="Modifier"
                            >
                              <FaEdit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => askDelete(ens.id)}
                              className="text-slate-500 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Supprimer"
                            >
                              <FaTrashAlt className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={canEdit ? 10 : 9}
                    className="text-center py-16 px-4"
                  >
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                      <FiSearch className="w-8 h-8 text-slate-300" />
                      <p className="text-sm font-medium text-slate-500">
                        Aucun enseignant trouvé.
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

export default Teacher;
