"use client";

import { Button, Notice, PageBody, PageHeader } from "@/ui";

// Unexpected failures (e.g. a store is down). Details go to the server log, not the page.
export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <PageHeader eyebrow="Error" title="Something went wrong" />
      <PageBody>
        <Notice tone="error">This page couldn’t load. Try again, and if it keeps failing, check the server log.</Notice>
        <div>
          <Button variant="secondary" onClick={reset}>
            Try again
          </Button>
        </div>
      </PageBody>
    </>
  );
}
