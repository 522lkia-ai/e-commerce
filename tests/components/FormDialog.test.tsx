import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormDialog, type FormField } from "@/components/shop/FormDialog";

const fields: FormField[] = [
  { id: "name", label: "Product name", required: true },
  { id: "price", label: "Price", type: "number", min: 1 },
  { id: "kind", label: "Kind", type: "select", options: ["standard", ["premium", "Premium"]] },
  { id: "note", label: "Note", type: "textarea", hint: "Shown on the product page." },
];

function renderDialog(initial: Record<string, string | number | boolean> = {}) {
  const onSubmit = vi.fn();
  const onCancel = vi.fn();
  render(
    <FormDialog
      visible
      spec={{ title: "Add product", submit: "Create product", fields }}
      fields={fields}
      initial={initial}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />,
  );
  return { onSubmit, onCancel };
}

describe("FormDialog", () => {
  it("shows the title and every field", () => {
    renderDialog();
    expect(screen.getAllByText("Add product").length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/Product name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Price/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Note/)).toBeInTheDocument();
  });

  it("keeps the hint of a field next to it", () => {
    renderDialog();
    expect(screen.getByText("Shown on the product page.")).toBeInTheDocument();
  });

  it("refuses an empty required field", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog();
    await user.click(screen.getByRole("button", { name: /Create product/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("This field is required.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("refuses a number below its minimum", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ name: "Wireless Mouse", price: 0 });
    await user.click(screen.getByRole("button", { name: /Create product/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter 1 or more.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("gives back the values of the form", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog();
    await user.type(screen.getByLabelText(/Product name/), "Wireless Mouse");
    await user.type(screen.getByLabelText(/Price/), "499");
    await user.type(screen.getByLabelText(/Note/), "Bluetooth, 2.4 GHz");
    await user.click(screen.getByRole("button", { name: /Create product/ }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Wireless Mouse", price: 499, note: "Bluetooth, 2.4 GHz" }),
    );
  });

  it("closes without saving when the dialog is dismissed", async () => {
    const user = userEvent.setup();
    const { onSubmit, onCancel } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("starts from the values it is given", () => {
    renderDialog({ name: "Wireless Mouse", price: 499 });
    expect(screen.getByLabelText(/Product name/)).toHaveValue("Wireless Mouse");
    expect(screen.getByLabelText(/Price/)).toHaveValue(499);
  });
});
