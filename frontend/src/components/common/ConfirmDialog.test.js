import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { ConfirmDialogProvider, useConfirm } from "./ConfirmDialog";

function ConfirmExample() {
  const confirm = useConfirm();
  const [result, setResult] = useState(null);

  const ask = () =>
    confirm({
      title: "Supprimer l'element",
      message: "Cette action est irréversible.",
      confirmText: "Oui",
      cancelText: "Non",
    }).then(setResult);

  return (
    <>
      <button onClick={ask}>Ouvrir</button>
      <span role="status">
        {result === null ? "en attente" : String(result)}
      </span>
    </>
  );
}

function DefaultConfirmExample() {
  const confirm = useConfirm();
  const [result, setResult] = useState(null);

  const ask = () => confirm({ title: "Effacer" }).then(setResult);

  return (
    <>
      <button onClick={ask}>Ouvrir</button>
      <span role="status">
        {result === null ? "en attente" : String(result)}
      </span>
    </>
  );
}

function renderWithProvider(ui) {
  return render(<ConfirmDialogProvider>{ui}</ConfirmDialogProvider>);
}

describe("ConfirmDialogProvider", () => {
  it("shows the dialog and resolves true on confirm", async () => {
    renderWithProvider(<ConfirmExample />);

    fireEvent.click(screen.getByText("Ouvrir"));

    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Supprimer l'element")).toBeInTheDocument();
    expect(screen.getByText("Cette action est irréversible.")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Oui"));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("true"),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("resolves false on cancel", async () => {
    renderWithProvider(<ConfirmExample />);

    fireEvent.click(screen.getByText("Ouvrir"));
    fireEvent.click(screen.getByText("Non"));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("false"),
    );
  });

  it("resolves false on escape", async () => {
    renderWithProvider(<ConfirmExample />);

    fireEvent.click(screen.getByText("Ouvrir"));
    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("false"),
    );
  });

  it("resolves false when clicking the backdrop", async () => {
    renderWithProvider(<ConfirmExample />);

    fireEvent.click(screen.getByText("Ouvrir"));
    fireEvent.click(screen.getByRole("alertdialog").parentElement);

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("false"),
    );
  });

  it("resolves false when clicking the close button", async () => {
    renderWithProvider(<ConfirmExample />);

    fireEvent.click(screen.getByText("Ouvrir"));
    fireEvent.click(screen.getByLabelText("Fermer"));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("false"),
    );
  });

  it("uses the default labels and resolves true", async () => {
    renderWithProvider(<DefaultConfirmExample />);

    fireEvent.click(screen.getByText("Ouvrir"));
    expect(screen.getByText("Confirmer")).toBeInTheDocument();
    expect(screen.getByText("Annuler")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Confirmer"));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("true"),
    );
  });

  it("throws when useConfirm is used outside the provider", () => {
    function Broken() {
      useConfirm();
      return null;
    }

    expect(() => render(<Broken />)).toThrow(/ConfirmDialogProvider/);
  });
});