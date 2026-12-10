import {
  anonymisedProvider,
  newProvider,
  providerEdited,
  providerPublished,
  providerReviewed,
  providerSubmittedForVerification,
  slugify,
  uniqueSlug,
  type ProviderRepository,
  type Provider,
} from "@bloom/core";

/** The memory store, plus a quick check the memory listings use for search. */
export interface MemoryProviders extends ProviderRepository {
  /** Deactivated, or hidden by an account's risk status. */
  isHidden(id: string): boolean;
  isDeactivated(id: string): boolean;
}

// `hiddenByAccount`: whether a provider's account keeps it off the site (the
// memory user store's hidesProvider).
export function createMemoryProviders(
  seed: Provider[],
  hiddenByAccount: (providerId: string) => boolean = () => false,
): MemoryProviders {
  const providers = [...seed];
  const isDeactivated = (id: string) => !!providers.find((p) => p.id === id)?.deletedAt;
  const isHidden = (id: string) => isDeactivated(id) || hiddenByAccount(id);
  const visible = (p: Provider | undefined) => (p && !isHidden(p.id) ? p : null);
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
    async getPublicById(id) {
      return visible(providers.find((p) => p.id === id));
    },
    async getPublicBySlug(slug) {
      return visible(providers.find((p) => p.slug === slug));
    },
    async listByStatus(status) {
      return providers.filter((p) => p.status === status && !p.deletedAt);
    },
    async listDeactivated() {
      return providers.filter((p) => p.deletedAt).sort((a, b) => b.deletedAt!.localeCompare(a.deletedAt!));
    },
    async create(input) {
      const slug = uniqueSlug(slugify(input.name, "provider"), (s) => providers.some((p) => p.slug === s));
      const provider = newProvider(`p${nextId++}`, slug, input, new Date().toISOString());
      providers.push(provider);
      return provider;
    },
    async review(id, decision) {
      return replace(id, (p) => providerReviewed(p, decision));
    },
    async update(id, changes) {
      return replace(id, (p) => providerEdited(p, changes));
    },
    async submitForVerification(id) {
      return replace(id, (p) => providerSubmittedForVerification(p, new Date().toISOString()));
    },
    async publish(id) {
      return replace(id, (p) => providerPublished(p, new Date().toISOString()));
    },
    async setDeleted(id, deletedAt) {
      replace(id, ({ deletedAt: _d, ...p }) => (deletedAt ? { ...p, deletedAt } : p));
    },
    async anonymise(id) {
      replace(id, anonymisedProvider);
    },
    isHidden,
    isDeactivated,
  };
}
