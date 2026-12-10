import { RISK_EFFECTS, type Account, type RiskLogEntry } from "@bloom/core";
import { formatDateTime } from "@/lib/format";
import { Card, CardHeader, RiskBadge } from "@/ui";
import { reactivateProvider, setProviderRisk } from "../actions";
import { ReactivateForm, RiskForm } from "./AccountForms";
import s from "./account.module.css";

const by = (who: string) => (who === "self" ? "the provider" : who === "retention" ? "the daily clean-up" : who);

// Side panel on a provider's page: the account's risk status, deletion details
// when deactivated, changing the status, reactivating, and the risk log.
export function AccountPanel({
  providerId,
  accounts,
  log,
  deactivated,
}: {
  providerId: string;
  accounts: Account[];
  log: RiskLogEntry[];
  deactivated: boolean;
}) {
  // One sign-in account per provider in practice; the status is set on all of them.
  const account = accounts[0];
  return (
    <Card aria-labelledby="account-risk">
      <CardHeader
        id="account-risk"
        eyebrow={deactivated ? "Account · deactivated" : "Account"}
        title="Account risk"
        actions={account && <RiskBadge status={account.riskStatus} />}
      />
      {!account ? (
        <p className={s.muted}>No one signs in to this provider yet.</p>
      ) : (
        <>
          <dl className={s.facts}>
            <dt>Sign-in email</dt>
            <dd>{accounts.map((a) => a.email ?? a.phone ?? "None").join(", ")}</dd>
            <dt>What this status does</dt>
            <dd>{RISK_EFFECTS[account.riskStatus]}</dd>
            {account.deletedAt && (
              <>
                <dt>Deactivated</dt>
                <dd>
                  {formatDateTime(account.deletedAt)} by {by(account.deletedBy ?? "staff")}
                </dd>
                <dt>Reason</dt>
                <dd>{account.deletionReason ?? "Not given"}</dd>
                {account.originalEmail && (
                  <>
                    <dt>Original email</dt>
                    <dd>{account.originalEmail} (free for a new sign-up)</dd>
                  </>
                )}
                {account.anonymisedAt && (
                  <>
                    <dt>Personal details removed</dt>
                    <dd>{formatDateTime(account.anonymisedAt)}</dd>
                  </>
                )}
              </>
            )}
          </dl>
          <RiskForm current={account.riskStatus} action={setProviderRisk.bind(null, providerId)} />
          {deactivated && (
            <div className={s.section}>
              <h3 className={s.heading}>Reactivate</h3>
              <p className={s.muted}>
                Puts the profile and listings back as they were, with the original email. The plan stays Free.
              </p>
              <ReactivateForm action={reactivateProvider.bind(null, providerId)} />
            </div>
          )}
        </>
      )}
      <div className={s.section}>
        <h3 className={s.heading}>Risk log</h3>
        {log.length === 0 ? (
          <p className={s.muted}>No changes yet.</p>
        ) : (
          <ol className={s.log}>
            {log.map((e) => (
              <li key={e.id}>
                <span className={s.change}>
                  {e.fromStatus !== e.toStatus && (
                    <>
                      <RiskBadge status={e.fromStatus} /> →{" "}
                    </>
                  )}
                  <RiskBadge status={e.toStatus} /> by {by(e.changedBy)}
                </span>
                <span className={s.muted}>{formatDateTime(e.changedAt)}</span>
                {e.note && <span>“{e.note}”</span>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}
