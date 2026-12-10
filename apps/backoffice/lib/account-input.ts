import {
  DELETION_REASON_MAX,
  RETENTION_DAYS_MAX,
  RISK_NOTE_MAX,
  formText,
  isRiskStatus,
  parseRetentionDays,
  type RiskStatus,
} from "@bloom/core";

type Parsed<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> };

const riskOf = (form: FormData): RiskStatus | undefined => {
  const raw = formText(form, "riskStatus");
  return isRiskStatus(raw) ? raw : undefined;
};

/** The delete dialog: a reason (required) and a risk status. */
export function parseDeactivation(form: FormData): Parsed<{ reason: string; riskStatus: RiskStatus }> {
  const reason = formText(form, "reason");
  const riskStatus = riskOf(form);
  const errors: Record<string, string> = {};
  if (!reason) errors.reason = "Say why this account is being deleted.";
  else if (reason.length > DELETION_REASON_MAX) errors.reason = `Keep it under ${DELETION_REASON_MAX} characters.`;
  if (!riskStatus) errors.riskStatus = "Choose a risk status.";
  return riskStatus && !Object.keys(errors).length
    ? { ok: true, value: { reason, riskStatus } }
    : { ok: false, errors };
}

/** The account risk panel: a new status and a note (both required). */
export function parseRiskChange(form: FormData): Parsed<{ to: RiskStatus; note: string }> {
  const note = formText(form, "note");
  const to = riskOf(form);
  const errors: Record<string, string> = {};
  if (!to) errors.riskStatus = "Choose a risk status.";
  if (!note) errors.note = "Add a note saying why.";
  else if (note.length > RISK_NOTE_MAX) errors.note = `Keep it under ${RISK_NOTE_MAX} characters.`;
  return to && !Object.keys(errors).length ? { ok: true, value: { to, note } } : { ok: false, errors };
}

export function parseRetentionForm(form: FormData): Parsed<number> {
  const days = parseRetentionDays(formText(form, "days"));
  return days === null
    ? { ok: false, errors: { days: `Enter whole days, from 1 to ${RETENTION_DAYS_MAX}.` } }
    : { ok: true, value: days };
}
