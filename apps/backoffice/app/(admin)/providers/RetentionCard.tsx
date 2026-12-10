"use client";

import { useActionState } from "react";
import { RETENTION_DAYS_MAX, initialFormState } from "@bloom/core";
import { Card, CardHeader, SubmitButton, TextField } from "@/ui";
import { runRetentionNow, saveRetentionDays, type RetentionFormState } from "./actions";
import s from "./retention.module.css";

// The retention setting for deleted accounts (NDPA) and "Run clean-up now".
// The clean-up also runs every day (vercel.json cron).
export function RetentionCard({ days }: { days: number }) {
  const [saved, save] = useActionState<RetentionFormState, FormData>(saveRetentionDays, initialFormState);
  const [run, runNow] = useActionState<RetentionFormState, FormData>(runRetentionNow, initialFormState);
  return (
    <Card aria-labelledby="retention">
      <CardHeader id="retention" eyebrow="Deleted accounts" title="Clean-up of personal details" />
      <p className={s.note}>
        Accounts deleted with a Clear risk status keep their personal details for this many days, then the daily
        clean-up removes their emails, phone, contact details and files. Accounts with any other risk status are never
        cleaned up.
      </p>
      <div className={s.row}>
        <form key={saved.attempt ?? 0} action={save} noValidate className={s.form}>
          <TextField
            name="days"
            label="Keep personal details for (days)"
            inputMode="numeric"
            maxLength={String(RETENTION_DAYS_MAX).length}
            defaultValue={saved.values?.days ?? String(days)}
            error={saved.errors?.days}
          />
          <div className={s.buttons}>
            <SubmitButton variant="secondary">Save</SubmitButton>
            <span role="status" className={s.done}>
              {saved.done ?? ""}
            </span>
          </div>
        </form>
        <form action={runNow} className={s.form}>
          <div className={s.buttons}>
            <SubmitButton variant="secondary">Run clean-up now</SubmitButton>
            <span role="status" className={s.done}>
              {run.done ?? ""}
            </span>
          </div>
        </form>
      </div>
    </Card>
  );
}
