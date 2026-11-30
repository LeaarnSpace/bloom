import type { Provider, ProviderRepository } from "@bloom/core";

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "provider"
  );
}

export function createMemoryProviders(seed: Provider[]): ProviderRepository {
  const providers = [...seed];
  // Ids keep counting past removed providers so an id is never reused.
  let nextId = Math.max(0, ...providers.map((p) => Number(p.id.slice(1)) || 0)) + 1;

  function replace(id: string, change: (p: Provider) => Provider): Provider | null {
    const i = providers.findIndex((p) => p.id === id);
    if (i === -1) return null;
    providers[i] = change(providers[i]!);
    return providers[i]!;
  }

  return {
    async getById(id) {
      return providers.find((p) => p.id === id) ?? null;
    },
    async getBySlug(slug) {
      return providers.find((p) => p.slug === slug) ?? null;
    },
    async listByStatus(status) {
      return providers.filter((p) => p.status === status);
    },
    async create(input) {
      const base = slugify(input.name);
      let slug = base;
      for (let n = 2; providers.some((p) => p.slug === slug); n++) slug = `${base}-${n}`;
      const provider: Provider = {
        ...input,
        id: `p${nextId++}`,
        slug,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      providers.push(provider);
      return provider;
    },
    async review(id, decision) {
      return replace(id, (p) => ({ ...p, status: decision.status, reviewNote: decision.note }));
    },
    // The slug is kept on rename so links parents already have keep working.
    async update(id, changes) {
      return replace(id, (p) => ({ ...p, ...changes }));
    },
    async submitForVerification(id) {
      return replace(id, (p) => ({
        ...p,
        status: "pending",
        reviewNote: undefined,
        verificationSubmittedAt: new Date().toISOString(),
      }));
    },
    async publish(id) {
      return replace(id, (p) => (p.publishedAt ? p : { ...p, publishedAt: new Date().toISOString() }));
    },
    async remove(id) {
      const i = providers.findIndex((p) => p.id === id);
      if (i !== -1) providers.splice(i, 1);
    },
  };
}
