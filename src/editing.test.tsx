// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EditableSection, EditPageButton, SectionsForm, SectionsSaveBar } from "./index";

afterEach(cleanup);

function Page({ search = "", onClose, initialOpen }: { search?: string; onClose?: () => void; initialOpen?: string[] }) {
  return (
    <SectionsForm action={() => {}} search={search} onClose={onClose} initialOpen={initialOpen} header={<EditPageButton />}>
      <EditableSection id="person" title="Person" view={<p>Kari</p>} fields={<input aria-label="Name" name="name" defaultValue="Kari" />} />
      <SectionsSaveBar />
    </SectionsForm>
  );
}

describe("SectionsForm", () => {
  it("opens read-only, and Edit opens the fields with only Done in the bar", async () => {
    render(<Page />);
    expect(screen.getByText("Kari")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();

    // A pencil: the name is only its tooltip and what screen readers say.
    const edit = screen.getByRole("button", { name: "Edit" });
    expect([edit.textContent, edit.title]).toEqual(["", "Edit"]);
    fireEvent.click(edit);
    expect(screen.getByLabelText("Name")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.getByRole("button", { name: "Done" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("shows Save and Cancel once something changed, and no hint sentence", async () => {
    render(<Page initialOpen={["person"]} />);
    // The form's copy is taken after two frames.
    await act(() => new Promise((r) => setTimeout(r, 50)));
    fireEvent.input(screen.getByLabelText("Name"), { target: { value: "Ola" } });
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy());
    const bar = screen.getByRole("button", { name: "Cancel" }).parentElement!;
    expect(bar.textContent).toBe("SaveCancel");
  });

  it("says its buttons in another language when given the words", async () => {
    render(
      <SectionsForm action={() => {}} initialOpen={["person"]}>
        <EditableSection id="person" view={null} fields={<input aria-label="Navn" name="name" defaultValue="Kari" />} />
        <SectionsSaveBar labels={{ save: "Lagre", cancel: "Avbryt", done: "Ferdig" }} />
      </SectionsForm>,
    );
    const done = screen.getByRole("button", { name: "Ferdig" });
    await act(() => new Promise((r) => setTimeout(r, 50)));
    fireEvent.input(screen.getByLabelText("Navn"), { target: { value: "Ola" } });
    await waitFor(() => expect(screen.getByRole("button", { name: "Avbryt" }).parentElement!.textContent).toBe("LagreAvbryt"));
    expect(done.isConnected).toBe(false);
  });

  it("Cancel closes the fields again", async () => {
    render(<Page initialOpen={["person"]} />);
    await act(() => new Promise((r) => setTimeout(r, 50)));
    fireEvent.input(screen.getByLabelText("Name"), { target: { value: "Ola" } });
    await waitFor(() => screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(screen.getByText("Kari")).toBeTruthy();
  });

  it("with onClose (a page for a new record), Done and Cancel call it instead of showing the read-only page", () => {
    const onClose = vi.fn();
    render(<Page initialOpen={["person"]} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Name")).toBeTruthy();
  });

  it("follows the address: ?edit opens the fields, ?saved closes them", () => {
    const { rerender } = render(<Page search="" />);
    rerender(<Page search="edit=1&error=Name+is+required" />);
    expect(screen.getByLabelText("Name")).toBeTruthy();
    rerender(<Page search="saved=1" />);
    expect(screen.queryByLabelText("Name")).toBeNull();
  });
});
