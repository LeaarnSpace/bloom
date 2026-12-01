"use client";

import { useRouter } from "next/navigation";
import { Button, ButtonLink, Notice, PageBody, PageHeader } from "@/ui";
import s from "./admin.module.css";

// Unexpected failures (e.g. a store is down). Details go to the server log, not
// the page. Shown inside the back office, with a way back.
export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  return (
    <>
      <PageHeader eyebrow="Error" title="Something went wrong" />
      <PageBody>
        <Notice tone="error">
          That didn’t work. Go back and try again; if it keeps failing, check the server log.
        </Notice>
        <div className={s.errorActions}>
          <Button onClick={() => router.back()}>← Go back</Button>
          <Button variant="secondary" onClick={reset}>
            Try again
          </Button>
          <ButtonLink href="/" variant="link">
            Overview
          </ButtonLink>
        </div>
      </PageBody>
    </>
  );
}
