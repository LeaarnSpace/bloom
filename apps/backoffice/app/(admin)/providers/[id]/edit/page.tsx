import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { locations, services } from "@/services";
import { Notice, PageBody, PageHeader } from "@/ui";
import { updateProvider } from "../../actions";
import { ProviderForm } from "../../ProviderForm";

export const metadata: Metadata = { title: "Edit provider · Bloom back office" };

export default async function EditProviderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const [provider, areas] = await Promise.all([services.providers.getById((await params).id), locations().all()]);
  if (!provider) notFound();
  const back = `/providers/${encodeURIComponent(provider.id)}`;
  return (
    <>
      <PageHeader
        eyebrow={<Link href={back}>{provider.name}</Link>}
        title="Edit provider"
        description="Correct profile details. Documents and CAC details are uploaded by the provider. Saving doesn’t change the approval status."
      />
      <PageBody>
        {provider.deletedAt ? (
          // Saving would put the logo back on the site.
          <Notice>
            This provider is deactivated, so the profile can’t be edited. <Link href={back}>Reactivate it</Link> under
            Account risk first.
          </Notice>
        ) : (
          <ProviderForm
            action={updateProvider.bind(null, provider.id)}
            provider={provider}
            locations={areas}
            cancelHref={back}
          />
        )}
      </PageBody>
    </>
  );
}
