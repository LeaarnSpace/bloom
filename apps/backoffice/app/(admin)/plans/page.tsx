import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { services } from "@/services";
import { Card, CardHeader, ConfirmDialog, PageBody, PageHeader } from "@/ui";
import { saveFeature, savePlan, setPreview } from "./actions";
import { FeatureForm, PlanForm } from "./PlanForms";
import s from "./plans.module.css";

export const metadata: Metadata = { title: "Plans · Bloom back office" };

// Provider plans: the preview switch, each plan's price, trial and features,
// and the features' names. The provider app reads all of it from here.
export default async function PlansPage() {
  await requireAdmin();
  const catalog = await services.plans.catalog();
  const preview = catalog.previewAllPro;

  return (
    <>
      <PageHeader
        eyebrow="Providers"
        title="Plans"
        description="What each plan costs and includes. Providers see these on their plans page and get the features straight away. Give a provider a plan or a trial on their page."
      />
      <PageBody>
        <Card aria-labelledby="preview">
          <CardHeader
            id="preview"
            eyebrow={preview ? "On" : "Off"}
            title="Preview: everyone gets Pro"
            actions={
              <ConfirmDialog
                triggerLabel={preview ? "Turn off" : "Turn on"}
                title={preview ? "Turn off the preview?" : "Turn on the preview?"}
                confirmLabel={preview ? "Turn off" : "Turn on"}
                action={setPreview.bind(null, !preview)}
                variant="secondary"
              >
                {preview
                  ? "Every provider goes to the plan they’re actually on: Free unless you gave them Pro or a trial."
                  : "Every provider gets Pro until you turn it off, whatever plan they’re on."}
              </ConfirmDialog>
            }
          />
          <p className={s.note}>
            {preview
              ? "On: every provider has Pro while Bloom is in preview, whatever plan they’re on. Their own plan applies once it’s off."
              : "Off: each provider has the plan they’re on."}
          </p>
        </Card>

        {catalog.plans.map((plan) => (
          <Card key={plan.key} aria-labelledby={`plan-${plan.key}`}>
            <CardHeader id={`plan-${plan.key}`} eyebrow="Plan" title={plan.name} />
            <PlanForm plan={plan} features={catalog.features} save={savePlan.bind(null, plan.key)} />
          </Card>
        ))}

        <Card aria-labelledby="features">
          <CardHeader id="features" eyebrow="Features" title="Names and descriptions" />
          <ul className={s.featureList}>
            {catalog.features.map((f) => (
              <li key={f.key}>
                <FeatureForm feature={f} save={saveFeature.bind(null, f.key)} />
              </li>
            ))}
          </ul>
        </Card>
      </PageBody>
    </>
  );
}
