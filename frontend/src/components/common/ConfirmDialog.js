import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { FiAlertTriangle, FiX } from "react-icons/fi";

const ConfirmContext = createContext(null);

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) {
    throw new Error("useConfirm doit être utilisé dans <ConfirmDialogProvider>");
  }
  return confirm;
}

export function ConfirmDialogProvider({ children }) {
  const [state, setState] = useState(null);
  const resolverRef = useRef(null);
  const cancelRef = useRef(null);

  const confirm = useCallback(
    ({
      title,
      message,
      confirmText = "Confirmer",
      cancelText = "Annuler",
      variant = "danger",
    }) =>
      new Promise((resolve) => {
        resolverRef.current = resolve;
        setState({ title, message, confirmText, cancelText, variant });
      }),
    []
  );

  const close = useCallback((value) => {
    setState(null);
    if (resolverRef.current) {
      resolverRef.current(value);
      resolverRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!state) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") close(false);
    };
    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => cancelRef.current?.focus(), 0);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      clearTimeout(focusTimer);
    };
  }, [state, close]);

  const isDanger = state?.variant === "danger";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {state && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) close(false);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby={state.message ? "confirm-dialog-message" : undefined}
            className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-ift-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 p-6 pb-0">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
                  isDanger
                    ? "border-rose-100 bg-rose-50 text-rose-600"
                    : "border-indigo-100 bg-indigo-50 text-ift-primary"
                }`}
              >
                <FiAlertTriangle className="h-5 w-5" />
              </div>

              <button
                type="button"
                onClick={() => close(false)}
                aria-label="Fermer"
                className="cursor-pointer rounded-full bg-slate-100 p-1.5 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>

            <div className="px-6 pt-4">
              <h3
                id="confirm-dialog-title"
                className="text-lg font-bold tracking-tight text-slate-900"
              >
                {state.title}
              </h3>
              {state.message && (
                <p id="confirm-dialog-message" className="mt-1.5 text-sm text-slate-500">
                  {state.message}
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 px-6 py-6 sm:flex-row sm:justify-end">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => close(false)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-ift-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                {state.cancelText}
              </button>
              <button
                type="button"
                onClick={() => close(true)}
                className={`cursor-pointer rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] ${
                  isDanger
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-ift-primary hover:opacity-95"
                }`}
              >
                {state.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
