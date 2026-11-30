import { PageBody, PageHeader } from "@/ui";

export default function Loading() {
  return (
    <>
      <PageHeader title="Loading…" />
      <PageBody>
        <p role="status">Loading…</p>
      </PageBody>
    </>
  );
}
