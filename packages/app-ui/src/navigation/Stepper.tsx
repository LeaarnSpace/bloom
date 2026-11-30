import Link from "next/link";
import s from "./Navigation.module.css";

// Figma stepper (onboarding 439:9173, add listing 439:9797): numbered dots
// joined by rules. Done steps can link back; the current one is marked.
export interface Step {
  label: string;
  href?: string;
}

// `done` overrides which steps show the tick (editing an earlier step keeps
// later finished steps ticked).
export function Stepper({
  steps,
  current,
  done,
  label = "Progress",
}: {
  steps: Step[];
  current: number;
  done?: number[];
  label?: string;
}) {
  return (
    <nav aria-label={label} className={s.stepperWrap}>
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
