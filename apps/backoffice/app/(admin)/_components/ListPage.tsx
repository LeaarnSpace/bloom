import type { ReactNode } from "react";
import { DataTable, EmptyState, FilterTabs, Notice, PageBody, PageHeader, SearchForm, type Column } from "@/ui";

// A review list (providers, listings, events, ads): the header with a tab per
// view and its count, a search, then the matching rows or why there are none.
// Each view is its own URL (`viewHref`), keeping the search.
export function ListPage<T, V extends string>({
  eyebrow,
  title,
  description,
  actions,
  views,
  view,
  viewLabel,
  viewCount,
  viewHref,
  deleted,
  notice,
  searchLabel,
  searchPlaceholder,
  q,
  keep,
  emptyTitle,
  emptyText,
  noun,
  columns,
  rows,
  rowKey,
  rowHref,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  views: readonly V[];
  view: V;
  viewLabel: (view: V) => string;
  viewCount: (view: V) => number;
  viewHref: (view: V) => string;
  /** The name of a record just deleted, confirmed above the search. */
  deleted?: string;
  /** Anything else shown above the search. */
  notice?: ReactNode;
  searchLabel: string;
  searchPlaceholder: string;
  q?: string;
  /** The other filters the search keeps. */
  keep: Record<string, string | undefined>;
  emptyTitle: string;
  emptyText?: string;
  /** What the rows are, for the table caption, e.g. "listings". */
  noun: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  rowHref: (row: T) => string;
}) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={actions}>
        <FilterTabs
          label="Filter by status"
          tabs={views.map((v) => ({
            href: viewHref(v),
            label: viewLabel(v),
            count: viewCount(v),
            current: v === view,
          }))}
        />
      </PageHeader>
      <PageBody>
        {deleted && <Notice tone="success">Deleted “{deleted}”.</Notice>}
        {notice}
        <SearchForm label={searchLabel} placeholder={searchPlaceholder} defaultValue={q} keep={keep} />
        {rows.length === 0 ? (
          <EmptyState title={emptyTitle}>{emptyText}</EmptyState>
        ) : (
          <DataTable
            caption={`${viewLabel(view)} ${noun}${q ? ` matching “${q}”` : ""}, ${rows.length} shown`}
            columns={columns}
            rows={rows}
            rowKey={rowKey}
            rowHref={rowHref}
          />
        )}
      </PageBody>
    </>
  );
}
