import type { Metadata } from "next";
import { NIGERIAN_STATES, stateLabel } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { locations } from "@/services";
import { Card, EmptyState, PageBody, PageHeader } from "@/ui";
import { addArea, addLocationState, removeArea, renameArea } from "./actions";
import { AddAreaForm, AddStateForm, AreaItem } from "./AreaForms";
import s from "./locations.module.css";

export const metadata: Metadata = { title: "Areas · Bloom back office" };

// The areas staff pick from on an event, and providers and listings choose
// from, state by state. They grow as events arrive (typing a new area on an
// event adds it here too); tidy them here.
export default async function LocationsPage() {
  await requireAdmin();
  const all = await locations().all();
  const listed = new Set(all.map((l) => l.state));
  const unlisted = NIGERIAN_STATES.filter((st) => !listed.has(st));

  return (
    <>
      <PageHeader
        eyebrow="Events"
        title="Areas"
        description="The areas events, providers and listings choose from, in each state. A new area typed on an event is added here too. Renaming an area also renames it on its events, providers and listings."
      />
      <PageBody>
        <AddStateForm states={unlisted} save={addLocationState} />
        {all.length ? (
          // Each state folds away; open one to see and change its areas.
          <Card>
            <ul className={s.states}>
              {all.map((location) => (
                <li key={location.state}>
                  <details className={s.state}>
                    <summary className={s.summary}>
                      <span className={s.stateName}>{stateLabel(location.state)}</span>
                      <span className={s.count}>
                        {location.areas.length === 1 ? "1 area" : `${location.areas.length} areas`}
                      </span>
                      <svg className={s.chevron} viewBox="0 0 16 16" aria-hidden="true">
                        <path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </summary>
                    <div className={s.body}>
                      {location.areas.length > 0 ? (
                        <ul className={s.areas}>
                          {location.areas.map((area) => (
                            <AreaItem
                              key={area}
                              area={area}
                              state={location.state}
                              rename={renameArea.bind(null, location.state, area)}
                              remove={removeArea.bind(null, location.state, area)}
                            />
                          ))}
                        </ul>
                      ) : (
                        <p className={s.none}>No areas yet.</p>
                      )}
                      <AddAreaForm state={location.state} save={addArea.bind(null, location.state)} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <EmptyState title="No areas yet">Add a state, then its areas.</EmptyState>
        )}
      </PageBody>
    </>
  );
}
