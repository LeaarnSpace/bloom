"use client";

import { useActionState } from "react";
import { NavIcon, Notice, SubmitButton } from "@/ui";
import { fetchEventPicture, type PictureFetchState } from "../actions";
import s from "../events.module.css";

// "Take picture from their page": the result shows here, on the same page.
export function PictureFetch({ eventId, hasPicture }: { eventId: string; hasPicture: boolean }) {
  const [state, action, pending] = useActionState(fetchEventPicture.bind(null, eventId), {} as PictureFetchState);
  return (
    <form action={action} className={s.fields}>
      {!pending && state.error && (
        <Notice tone="error">
          <strong>No picture from their page.</strong> {state.error}
        </Notice>
      )}
      {!pending && state.done && <Notice tone="success">Picture taken from the organiser’s page.</Notice>}
      <div className={s.buttons}>
        <SubmitButton variant="secondary" size="sm">
          {!pending && <NavIcon name="upload" size={16} />}
          {pending ? "Fetching…" : hasPicture ? "Replace with picture from their page" : "Take picture from their page"}
        </SubmitButton>
      </div>
    </form>
  );
}
