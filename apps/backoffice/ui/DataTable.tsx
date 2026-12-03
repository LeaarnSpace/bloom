import type { ReactNode } from "react";
import { ClickableRow } from "./ClickableRow";
import s from "./DataTable.module.css";

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  align?: "start" | "end";
}

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  rowHref,
  captionHidden,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  // Clicking anywhere on a row (outside its links and buttons) opens this page.
  // A mouse convenience only: the row must still contain a real link there.
  rowHref?: (row: T) => string;
  // Keep the caption for screen readers when the page heading already says it.
  captionHidden?: boolean;
}) {
  return (
    <div className={s.wrap}>
      <table className={s.table}>
        <caption className={captionHidden ? "visually-hidden" : s.caption}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.header} scope="col" className={`${s.th} ${c.align === "end" ? s.end : ""}`}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const cells = columns.map((c) => (
              <td key={c.header} data-label={c.header} className={`${s.td} ${c.align === "end" ? s.end : ""}`}>
                {c.cell(row)}
              </td>
            ));
            return rowHref ? (
              <ClickableRow key={rowKey(row)} href={rowHref(row)} className={`${s.row} ${s.clickable}`}>
                {cells}
              </ClickableRow>
            ) : (
              <tr key={rowKey(row)} className={s.row}>
                {cells}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
