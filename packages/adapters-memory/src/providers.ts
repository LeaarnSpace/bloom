import {
  anonymisedProvider,
  isInArea,
  newProvider,
  providerEdited,
  providerPublished,
  providerReviewed,
  providerSubmittedForVerification,
  slugify,
  uniqueSlug,
  type ProviderRepository,
  type Provider,
  type ProviderStatus,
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
  const byStatus = (status: ProviderStatus) => providers.filter((p) => p.status === status && !p.deletedAt);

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
    async getPublicByIds(ids) {
      const wanted = new Set(ids);
      return new Map(providers.filter((p) => wanted.has(p.id) && !isHidden(p.id)).map((p) => [p.id, p]));
    },
    async existingIds(ids) {
      const wanted = new Set(ids);
      return new Set(providers.filter((p) => wanted.has(p.id)).map((p) => p.id));
    },
    async listByStatus(status) {
      return byStatus(status);
    },
    async listByStatuses(statuses) {
      return [...new Set(statuses)].flatMap(byStatus);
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
    async renameArea(state, from, to) {
      let changed = 0;
      providers.forEach((p, i) => {
        if (!isInArea(p, state, from)) return;
        providers[i] = { ...p, area: to };
        changed++;
      });
      return changed;
    },
    isHidden,
    isDeactivated,
  };
}
