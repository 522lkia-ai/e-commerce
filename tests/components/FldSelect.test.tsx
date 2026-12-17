import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FldSelect from "@/components/prime/FldSelect";

const options = (
  <>
    <option value="delhivery">Delhivery</option>
    <option value="bluedart">Blue Dart</option>
    <option value="dtdc">DTDC</option>
  </>
);

describe("FldSelect", () => {
  it("shows the label of the selected option", () => {
    render(<FldSelect value="bluedart" onChange={() => {}} aria-label="Courier partner">{options}</FldSelect>);
    expect(screen.getByLabelText("Courier partner")).toHaveValue("Blue Dart");
  });

  it("reports the picked value through a native-like event", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(
      <FldSelect value="delhivery" onChange={onChange} aria-label="Courier partner">{options}</FldSelect>,
    );

    await user.click(container.querySelector(".sel-trigger") as HTMLElement);

    const panel = await waitFor(() => {
      const el = document.querySelector(".sel-panel");
      expect(el).not.toBeNull();
      return el as HTMLElement;
    });
    await user.click(within(panel).getByText("DTDC"));

    expect(onChange).toHaveBeenCalledTimes(1);
    const event = onChange.mock.calls[0][0] as { target: { value: string } };
    expect(event.target.value).toBe("dtdc");
  });

  it("opens the list of options", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <FldSelect value="delhivery" onChange={() => {}} aria-label="Courier partner">{options}</FldSelect>,
    );
    await user.click(container.querySelector(".sel-trigger") as HTMLElement);
    const panel = await waitFor(() => {
      const el = document.querySelector(".sel-panel");
      expect(el).not.toBeNull();
      return el as HTMLElement;
    });
    expect(within(panel).getByText("Blue Dart")).toBeInTheDocument();
  });

  it("marks itself as invalid", () => {
    const { container } = render(
      <FldSelect value="delhivery" onChange={() => {}} className="is-invalid">{options}</FldSelect>,
    );
    expect(container.querySelector(".sel.is-invalid")).not.toBeNull();
  });

  it("keeps the layout classes of the original select", () => {
    const { container } = render(
      <FldSelect value="delhivery" onChange={() => {}} className="fld w-40">{options}</FldSelect>,
    );
    const root = container.querySelector(".sel");
    expect(root?.className).toContain("w-40");
    expect(root?.className).not.toContain("fld ");
  });
});
