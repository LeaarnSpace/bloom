"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ImportRow } from "@/lib/event-import";
import { Card, CardHeader, FileDrop, Notice, SubmitButton } from "@/ui";
import type { ImportState } from "@/lib/event-import-run";
import { importEvents } from "./actions";
import f from "../../_components/forms.module.css";
import s from "../events.module.css";

type ImportAction = (state: ImportState, formData: FormData) => Promise<ImportState>;

export function ImportForm({ action = importEvents }: { action?: ImportAction }) {
  const [state, formAction, pending] = useActionState(action, {} as ImportState);
  const report = state.report;
  const columnsWrong = state.error?.includes("column names");

  return (
    <div className={f.form}>
      <Card aria-labelledby="upload">
        <CardHeader id="upload" title="Upload" />
        <form action={formAction} className={f.fields} noValidate>
          {state.error && !pending && (
            <Notice tone="error">
              <strong>{state.fileName ? `${state.fileName} wasn’t imported.` : "Nothing was imported."}</strong>{" "}
              {state.error}
              {columnsWrong && (
                <>
                  {" "}
                  Put the events into the <a href="/events/import/template">template</a>’s columns and upload it again.
                </>
              )}
            </Notice>
          )}
          <FileDrop
            name="file"
            accept=".xlsx,.csv"
            label="Spreadsheet"
            hint={
              <>
                .xlsx or .csv, one event per row, column names in the first row.{" "}
                <a href="/events/import/template">Download the template</a>. Uploading the same file again only adds
                rows that aren’t in yet.
              </>
            }
            sent={state.fileName}
            busy={pending}
            failed={!!state.error}
          />
          <div className={f.buttons}>
            <SubmitButton disabled={pending}>{pending ? "Importing…" : "Import"}</SubmitButton>
          </div>
        </form>
      </Card>

      {report && (
        <Card aria-labelledby="result">
          <CardHeader id="result" title={`Result for ${state.fileName}`} />
          <div className={f.fields}>
            <Notice tone={report.problems.length ? "info" : "success"}>
              {count(report.added.length, "event")} added as pending
              {report.duplicates.length > 0 && `, ${report.duplicates.length} already in`}
              {report.problems.length > 0 && `, ${count(report.problems.length, "row")} to fix`}.
            </Notice>

            {report.problems.length > 0 && (
              <Section title="To fix" note="Correct these in the spreadsheet and upload it again.">
                {report.problems.map((p) => (
                  <li key={p.row}>
                    <RowName row={p} />
                    <ul className={s.importErrors}>
                      {p.errors.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </Section>
            )}

            {report.added.length > 0 && (
              <Section
                title="Added"
                note={`${report.added.filter((a) => a.picture).length} of ${report.added.length} with a picture from their website. Add the rest on each event’s page.`}
              >
                {report.added.map((a) => (
                  <li key={a.row}>
                    <RowName row={a} href={`/events/${encodeURIComponent(a.id)}`} />
                    <p className={s.muted}>
                      {a.picture ? "Picture from their website" : `No picture: ${a.pictureNote}`}
                    </p>
                    {a.newArea && (
                      <p className={s.muted}>
                        New area added: {a.newArea}. Fix it on the <Link href="/locations">Areas</Link> page if it’s a
                        typo.
                      </p>
                    )}
                  </li>
                ))}
              </Section>
            )}

            {report.duplicates.length > 0 && (
              <Section title="Already in" note="Same title, first day and venue as an event in the back office.">
                {report.duplicates.map((d) => (
                  <li key={d.row}>
                    <RowName row={d} />
                  </li>
                ))}
              </Section>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className={s.importSection}>
      <h3 className={s.importTitle}>{title}</h3>
      {note && <p className={s.muted}>{note}</p>}
      <ul className={s.importList}>{children}</ul>
    </section>
  );
}

function RowName({ row, href }: { row: ImportRow; href?: string }) {
  return (
    <span>
      <span className={s.muted}>Row {row.row}</span> · {href ? <Link href={href}>{row.title}</Link> : row.title}
    </span>
  );
}
