import type { ReactNode } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { ColumnGroup } from "primereact/columngroup";
import { Row } from "primereact/row";

export interface TableCol<T> {
  label: string;
  num?: boolean;
  cell: (row: T, index: number) => ReactNode;
}

interface SimpleTableProps<T extends object> {
  cols: TableCol<T>[];
  rows: T[];
  /** Minimum width in rem before the table scrolls sideways. */
  min?: number;
  /** Max height (CSS) with sticky header, for long lists. */
  max?: string;
  /** What to show when there are no rows (PrimeReact's default message when omitted); `false` renders an empty body, like the template. */
  empty?: ReactNode | false;
  /** Optional totals row (`<tfoot><tr class="font-bold">`), one cell per column. */
  foot?: { cell: ReactNode; num?: boolean; className?: string }[];
}

/** The catalog-style `.tbl` table on PrimeReact DataTable (no sorting or paging: for report blocks). */
export default function SimpleTable<T extends object>({ cols, rows, min = 36, max, foot, empty }: SimpleTableProps<T>) {
  return (
    <DataTable
      unstyled
      value={rows}
      emptyMessage={empty === false ? undefined : empty}
      footerColumnGroup={foot ? (
        <ColumnGroup>
          <Row className="font-bold">
            {foot.map((f, i) => <Column key={i} footer={f.cell} footerClassName={`${f.num ? "num" : ""} ${f.className ?? ""}`.trim()} />)}
          </Row>
        </ColumnGroup>
      ) : undefined}
      pt={{
        wrapper: { className: `overflow-x-auto ${max ? "overflow-y-auto" : ""}`, style: max ? { maxHeight: max } : undefined },
        table: { className: "tbl", style: { minWidth: `${min}rem` } },
        ...(empty === false ? { emptyMessage: { hidden: true } } : {}),
      }}
    >
      {cols.map((c) => (
        <Column
          key={c.label}
          header={c.label}
          headerClassName={`${c.num ? "num" : ""}`}
          bodyClassName={c.num ? "num" : ""}
          headerStyle={max ? { position: "sticky", top: 0, zIndex: 1 } : undefined}
          body={(row: T, o) => c.cell(row, o.rowIndex)}
        />
      ))}
    </DataTable>
  );
}
