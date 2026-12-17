import { useState, type FormEvent, type ReactNode } from "react";
import { db, nextId, save, slug, subsOf } from "@/core/data/catalog";
import { download, parseCSV, toCSV } from "@/utils/csv";
import FormField from "@/components/ui/FormField";
import PanelDialog from "./PanelDialog";
import { toast } from "./toast";

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Called after drafts were added, so the list can switch to the Draft tab. */
  onImported: () => void;
}

interface Result { msg: ReactNode; bad: boolean }

/** Pure import: parses the CSV, adds valid rows as drafts and describes what happened. */
function runImport(text: string): { result: Result; added: number } {
  const rows = parseCSV(text);
  if (rows.length < 2) return { result: { msg: "Add a header row and at least one product.", bad: true }, added: 0 };
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (k: string) => head.indexOf(k);
  if (["name", "category", "price"].some((k) => col(k) < 0)) {
    return { result: { msg: <>The header must include <b>name</b>, <b>category</b> and <b>price</b>.</>, bad: true }, added: 0 };
  }
  let added = 0;
  const skipped: string[] = [];
  rows.slice(1).forEach((r, i) => {
    const get = (k: string) => (col(k) >= 0 ? (r[col(k)] || "").trim() : "");
    const c = db.categories.find((x) => x.name.toLowerCase() === get("category").toLowerCase());
    const price = Number(get("price"));
    if (!get("name")) { skipped.push(`Row ${i + 2}: missing name`); return; }
    if (!c) { skipped.push(`Row ${i + 2}: unknown category “${get("category")}”`); return; }
    if (!(price >= 0) || get("price") === "") { skipped.push(`Row ${i + 2}: invalid price`); return; }
    const b = db.brands.find((x) => x.name.toLowerCase() === get("brand").toLowerCase());
    let sku = get("sku");
    if (!sku || db.products.some((p) => p.sku === sku)) sku = `IMP-${String(Date.now()).slice(-5)}${i}`;
    const now = new Date().toISOString();
    db.products.unshift({
      id: nextId("product"), sku, name: get("name"), slug: slug(get("name")), catId: c.id, subId: subsOf(c.id)[0]?.id || "", brandId: b ? b.id : "",
      price, compare: null, cost: Math.round(price * 0.55), status: "draft", rating: 0, reviews: 0, sold: 0, image: "", images: [], icon: c.icon, tone: c.tone, tags: [], desc: "", barcode: "",
      outlets: { main: Math.max(0, parseInt(get("stock"), 10) || 0), mall: 0, airport: 0, online: 0 }, reorder: 10, taxClass: "gst-18", weight: 0, dims: [0, 0, 0], shipClass: "standard",
      seo: { title: "", desc: "" }, channels: { pos: true, online: false, market: false }, createdAt: now, updatedAt: now,
    });
    added++;
  });
  if (added) save();
  const msg = (
    <>
      <b>{added}</b> product{added === 1 ? "" : "s"} imported as drafts.
      {skipped.length > 0 && <><br />Skipped {skipped.length}: {skipped.slice(0, 4).join("; ")}{skipped.length > 4 ? "…" : ""}</>}
    </>
  );
  return { result: { msg, bad: !added }, added };
}

export default function ImportDialog({ visible, onClose, onImported }: Props) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  const close = () => { setResult(null); onClose(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { result: res, added } = runImport(text);
    setResult(res);
    if (added) {
      toast(`${added} product${added === 1 ? "" : "s"} imported as drafts`);
      onImported();
      setTimeout(close, 1400);
    }
  };

  return (
    <PanelDialog visible={visible} onHide={close} label="Import products">
      <form className="dlg-panel" onSubmit={submit} noValidate>
        <div className="dlg-head">
          <span className="oc-ico tone-sky"><i className="ti ti-file-import" /></span>
          <div className="min-w-0 flex-1"><p className="text-base font-extrabold text-ink">Import products</p><p className="text-xs text-muted">Add many products at once from a CSV file. They arrive as drafts.</p></div>
          <button type="button" className="ibtn" onClick={close} aria-label="Close"><i className="ti ti-x" /></button>
        </div>
        <div className="dlg-body space-y-4">
          <label className="drop" htmlFor="import-file">
            <i className="ti ti-cloud-upload" />
            <span className="text-sm font-bold text-ink">{fileName || "Choose a CSV file"}</span>
            <span className="text-xs">or paste rows below. Columns: <b className="text-ink">name, category, brand, price, stock, sku</b></span>
            <input
              id="import-file" type="file" accept=".csv,text/csv" className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setFileName(f.name);
                setText(await f.text());
              }}
            />
          </label>
          <FormField label="CSV rows" htmlFor="import-text" hint={undefined}>
            <textarea
              id="import-text" className="fld font-mono !text-xs" rows={5} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={"name,category,brand,price,stock,sku\nStudio Headphones,Audio,Auralis,6499,24,AUD-HP-901"}
            />
            <p className="fld-hint">
              Category and brand must match an existing name.{" "}
              <button
                type="button" className="font-semibold text-primary underline-offset-2 hover:underline"
                onClick={() => download("products-sample.csv", toCSV([["name", "category", "brand", "price", "stock", "sku"], ["Studio Headphones", "Audio", "Auralis", 6499, 24, "AUD-HP-901"], ["Travel Duffel", "Bags", "Terrae", 3499, 12, "BAG-DF-114"]]))}
              >Download a sample file</button>
            </p>
          </FormField>
          {result && <p className={`rounded-xl p-3 text-xs ${result.bad ? "bg-danger/10 text-danger" : "bg-success/10 text-success"}`} role="status">{result.msg}</p>}
        </div>
        <div className="dlg-foot">
          <button type="button" className="btn-soft" onClick={close}>Cancel</button>
          <button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-check" />Import products</button>
        </div>
      </form>
    </PanelDialog>
  );
}
