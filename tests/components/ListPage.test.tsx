import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ListPage from "@/components/shop/ListPage";

interface Item { id: string; name: string; qty: number; state: string }

const rows: Item[] = [
  { id: "A1", name: "Wireless Mouse", qty: 12, state: "new" },
  { id: "A2", name: "Mechanical Keyboard", qty: 4, state: "old" },
  { id: "A3", name: "USB-C Hub", qty: 30, state: "new" },
];

const onAccept = vi.fn();

const cfg = {
  group: "catalog" as const,
  current: "products" as const,
  title: "All Products",
  description: "Every product of the catalogue.",
  icon: "ti-package",
  pageKey: "test-products",
  noun: "product",
  rows: () => rows,
  kpis: (all: Item[]) => [{ label: "Products", icon: "ti-package", value: all.length }],
  tabs: [["new", "New", (r: Item) => r.state === "new"]] as [string, string, (r: Item) => boolean][],
  search: (r: Item) => r.name,
  sorts: { name: ["Name", (a: Item, b: Item) => a.name.localeCompare(b.name)] as const },
  columns: [
    { h: "Product", render: (r: Item) => r.name },
    { h: "Qty", cls: "num", render: (r: Item) => r.qty },
  ],
  actions: [{ id: "accept", icon: "ti-check", label: "Accept", primary: true, run: (r: Item) => { r.state = "accepted"; onAccept(r.id); } }],
};

/** The KPI values count up; asking for the reduced motion makes them land on the final number at once. */
const originalMatchMedia = window.matchMedia;

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

afterAll(() => {
  window.matchMedia = originalMatchMedia;
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/products"]}>
      <ListPage<Item> {...cfg} />
    </MemoryRouter>,
  );
}

describe("ListPage", () => {
  it("renders the rows of the collection", () => {
    renderPage();
    expect(screen.getByText("Wireless Mouse")).toBeInTheDocument();
    expect(screen.getByText("Mechanical Keyboard")).toBeInTheDocument();
    expect(screen.getByText("USB-C Hub")).toBeInTheDocument();
  });

  it("shows the KPI of the whole collection", async () => {
    const { container } = renderPage();
    expect(container.querySelector(".kpi-label")?.textContent).toBe("Products");
    // the value counts up, so give the animation time to land
    await waitFor(() => expect(container.querySelector(".kpi2-value")?.textContent).toBe("3"), { timeout: 5000 });
  });

  it("filters the rows with the search box", async () => {
    const user = userEvent.setup();
    renderPage();
    const box = screen.getByPlaceholderText(/search/i);
    await user.type(box, "keyboard");
    await waitFor(() => expect(screen.queryByText("Wireless Mouse")).toBeNull());
    expect(screen.getByText("Mechanical Keyboard")).toBeInTheDocument();
  });

  it("runs the action of a row", async () => {
    const user = userEvent.setup();
    onAccept.mockClear();
    renderPage();
    const row = screen.getByText("Wireless Mouse").closest("tr");
    expect(row).not.toBeNull();
    const buttons = within(row as HTMLElement).getAllByRole("button");
    await user.click(buttons[buttons.length - 1]);
    expect(onAccept).toHaveBeenCalledWith("A1");
  });

  it("shows the quick view drawer of a row", async () => {
    const user = userEvent.setup();
    renderPage();
    const row = screen.getByText("USB-C Hub").closest("tr");
    const buttons = within(row as HTMLElement).getAllByRole("button");
    await user.click(buttons[0]);
    await waitFor(() => expect(screen.getAllByText("USB-C Hub").length).toBeGreaterThan(1));
  });
});
