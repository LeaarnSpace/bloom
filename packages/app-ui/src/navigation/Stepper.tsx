import Link from "next/link";
import s from "./Navigation.module.css";

// Figma stepper (onboarding 439:9173, add listing 439:9797): numbered dots
// joined by rules. Done steps can link back; the current one is marked.
export interface Step {
  label: string;
  href?: string;
}

// `done` overrides which steps show the tick (editing an earlier step keeps
// later finished steps ticked). `compact` swaps the dots for the phone summary
// below 640px (Figma "Listing progress", 3287:64870): "Step 2 of 4 • Create
// profile", a bar per step and the next step.
export function Stepper({
  steps,
  current,
  done,
  label = "Progress",
  compact = false,
}: {
  steps: Step[];
  current: number;
  done?: number[];
  label?: string;
  compact?: boolean;
}) {
  const next = steps[current + 1];
  return (
    <nav aria-label={label} className={compact ? `${s.stepperWrap} ${s.compactable}` : s.stepperWrap}>
      {compact && (
        <div className={s.summary}>
          <p className={s.summaryStep}>
            <strong>
              Step {current + 1} of {steps.length}
            </strong>
            <span aria-hidden="true"> • </span>
            <span className="visually-hidden">: </span>
            {steps[current]?.label}
          </p>
          <div className={s.summaryRow}>
            <span className={s.bars} aria-hidden="true">
              {steps.map((step, i) => (
                <span key={step.label} className={i <= current ? `${s.bar} ${s.barOn}` : s.bar} />
              ))}
            </span>
            {next && <span className={s.summaryNext}>Next: {next.label}</span>}
          </div>
        </div>
      )}
      <ol className={s.stepper}>
        {steps.map((step, i) => {
          const state = i === current ? "active" : (done ? done.includes(i) : i < current) ? "done" : "todo";
          const content = (
            <>
              <span className={`${s.dot} ${s[`dot_${state}`]}`} aria-hidden="true">
                {state === "done" ? "✓" : i + 1}
              </span>
              <span className={`${s.stepLabel} ${s[`label_${state}`]}`} data-text={step.label}>
                {step.label}
                {state === "done" && <span className="visually-hidden"> (done)</span>}
              </span>
            </>
          );
          return (
            <li key={step.label} className={s.step} aria-current={state === "active" ? "step" : undefined}>
              {step.href && state !== "active" ? (
                <Link href={step.href} className={s.stepInner}>
                  {content}
                </Link>
              ) : (
                <span className={s.stepInner}>{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
