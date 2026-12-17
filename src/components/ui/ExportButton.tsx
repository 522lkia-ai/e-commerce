import { toCSV, download } from "@/utils/csv";
import { notify } from "@/core/ui/feedback";

type Cell = string | number | null | undefined;

interface ExportButtonProps {
  file: string;
  headers: string[];
  rows: Cell[][];
  label?: string;
}

/** "Export CSV" button for a report block. */
export default function ExportButton({ file, headers, rows, label = "Export CSV" }: ExportButtonProps) {
  return (
    <button
      type="button"
      className="btn-soft"
      onClick={() => {
        download(file, toCSV([headers, ...rows]));
        notify.info(`Exported ${rows.length} rows`);
      }}
    >
      <i className="ti ti-file-export" />{label}
    </button>
  );
}
