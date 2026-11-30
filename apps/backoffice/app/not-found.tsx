import { ButtonLink, EmptyState, PageBody, PageHeader } from "@/ui";

export default function NotFound() {
  return (
    <main>
      <PageHeader eyebrow="Not found" title="Nothing here" />
      <PageBody>
        <EmptyState
          title="This page or record doesn’t exist"
          action={
            <ButtonLink href="/" variant="secondary">
              Back to overview
            </ButtonLink>
          }
        >
          It may have been removed, or the link is wrong.
        </EmptyState>
      </PageBody>
    </main>
  );
}
