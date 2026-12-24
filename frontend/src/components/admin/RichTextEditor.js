import { useEffect, useRef, useState } from "react";
import { FiBold, FiItalic, FiList, FiRotateCcw } from "react-icons/fi";
import { MdFormatListNumbered } from "react-icons/md";

const HIGHLIGHT_COLORS = [
  { label: "Aucun", value: "transparent", swatch: "bg-white border-slate-300" },
  {
    label: "Jaune",
    value: "#fef08a",
    swatch: "bg-yellow-200 border-yellow-300",
  },
  { label: "Vert", value: "#bbf7d0", swatch: "bg-green-200 border-green-300" },
  { label: "Bleu", value: "#bae6fd", swatch: "bg-sky-200 border-sky-300" },
  { label: "Rose", value: "#fecdd3", swatch: "bg-rose-200 border-rose-300" },
];

export function extractPlainText(htmlOrText = "") {
  if (!htmlOrText) return "";
  if (typeof document === "undefined") {
    return String(htmlOrText)
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  const temp = document.createElement("div");
  temp.innerHTML = String(htmlOrText);
  return (temp.textContent || temp.innerText || "")
    .replace(/\u00a0/g, " ")
    .trim();
}

function normalizeInitialHtml(val = "") {
  if (!val) return "";
  // Si c'est déjà du HTML, on le garde tel quel
  if (/<[a-z][\s\S]*>/i.test(val)) return val;
  // Sinon on convertit les paragraphes texte en <p> pour un comportement cohérent
  return val
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((block) => `<p>${block.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function RichTextEditor({
  id = "ann-content-editor",
  value,
  onChange,
  maxLength = 20000,
  placeholder = "Rédigez le contenu de l'annonce…",
}) {
  const editorRef = useRef(null);
  const [activeHighlight, setActiveHighlight] = useState("#fef08a");
  const [charCount, setCharCount] = useState(
    () => extractPlainText(value).length,
  );

  // Synchronise le contenu lors de l'ouverture / changement d'annonce
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const nextHtml = normalizeInitialHtml(value);
    if (el.innerHTML !== nextHtml) {
      el.innerHTML = nextHtml;
    }
    setCharCount(extractPlainText(nextHtml).length);
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const plain = extractPlainText(el.innerHTML);
    setCharCount(plain.length);
    onChange(plain ? el.innerHTML : "");
  };

  const exec = (command, commandValue = null) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const applyHighlight = (color) => {
    setActiveHighlight(color);
    if (color === "transparent") {
      exec("hiliteColor", "transparent");
      exec("backColor", "transparent");
    } else {
      exec("hiliteColor", color);
      exec("backColor", color);
    }
  };

  const handleParagraph = () => {
    exec("formatBlock", "P");
  };

  const handleClearFormatting = () => {
    exec("removeFormat");
    exec("formatBlock", "P");
  };

  const isEmpty = charCount === 0;

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-ift-primary transition-all">
      {/* Barre d'outils minimaliste */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50/80 border-b border-slate-200/80">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={handleParagraph}
            title="Paragraphe"
            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            ¶ Paragraphe
          </button>

          <span className="h-4 w-px bg-slate-200 mx-1" />

          <button
            type="button"
            onClick={() => exec("bold")}
            title="Gras"
            aria-label="Gras"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <FiBold className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => exec("italic")}
            title="Italique"
            aria-label="Italique"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <FiItalic className="w-3.5 h-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-200 mx-1" />

          <button
            type="button"
            onClick={() => exec("insertUnorderedList")}
            title="Liste à puces"
            aria-label="Liste à puces"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <FiList className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => exec("insertOrderedList")}
            title="Liste numérotée"
            aria-label="Liste numérotée"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <MdFormatListNumbered className="w-4 h-4" />
          </button>

          <span className="h-4 w-px bg-slate-200 mx-1" />

          {/* Fond du texte (surlignage) */}
          <div className="flex items-center gap-1" title="Fond du texte">
            <span className="text-[11px] font-medium text-slate-500 mr-0.5 hidden sm:inline">
              Fond :
            </span>
            {HIGHLIGHT_COLORS.map((item) => {
              const selected = activeHighlight === item.value;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => applyHighlight(item.value)}
                  title={`Fond ${item.label}`}
                  aria-label={`Fond ${item.label}`}
                  className={`w-5 h-5 rounded-md border flex items-center justify-center transition-transform cursor-pointer ${
                    item.swatch
                  } ${selected ? "ring-2 ring-ift-primary scale-105" : "opacity-85 hover:opacity-100"}`}
                >
                  {item.value === "transparent" && (
                    <span className="text-[10px] leading-none text-slate-500">
                      ×
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleClearFormatting}
            title="Réinitialiser la mise en forme"
            aria-label="Réinitialiser la mise en forme"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors ml-0.5 cursor-pointer"
          >
            <FiRotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <span
          className={`text-[11px] tabular-nums ${
            charCount > maxLength
              ? "text-red-600 font-semibold"
              : "text-slate-400"
          }`}
        >
          {charCount} / {maxLength}
        </span>
      </div>

      {/* Zone d'édition */}
      <div className="relative">
        {isEmpty && (
          <div className="pointer-events-none absolute top-3 left-3.5 right-3.5 text-sm text-slate-400 select-none">
            {placeholder}
          </div>
        )}
        <div
          id={id}
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          className="min-h-[150px] max-h-[300px] overflow-y-auto px-3.5 py-3 text-sm text-slate-800 leading-relaxed focus:outline-none [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_li]:my-0.5"
        />
      </div>
    </div>
  );
}
