import { randomUUID } from "node:crypto";
import { and, desc, eq, isNotNull, isNull, like, or } from "drizzle-orm";
import {
  anonymisedProvider,
  newProvider,
  providerEdited,
  providerPublished,
  providerReviewed,
  providerSubmittedForVerification,
  slugify,
  uniqueSlug,
  type Provider,
  type ProviderInput,
  type ProviderRepository,
} from "@bloom/core";
import type { Executor } from "./client";
import { providers } from "./schema";
import { onSite } from "./visibility";

type Row = typeof providers.$inferSelect;

// Columns win over `data` for the fields they hold. A provider's plan used to
// be kept in `data` too; it's in provider_subscriptions now, so any old copy is
// dropped (and goes from the row on the next save).
const toProvider = (r: Row): Provider => ({
  ...withoutPlan(r.data as Omit<Provider, "id" | "slug" | "name" | "status" | "createdAt" | "deletedAt">),
  id: r.id,
  slug: r.slug,
  name: r.name,
  status: r.status as Provider["status"],
  createdAt: r.createdAt.toISOString(),
  ...(r.deletedAt && { deletedAt: r.deletedAt.toISOString() }),
});

const withoutPlan = <T extends object>(data: T): T => {
  const { plan: _plan, ...rest } = data as T & { plan?: unknown };
  return rest as T;
};

// Stored as JSON: drop undefined so "cleared" fields really disappear.
const dataOf = ({ id: _i, slug: _s, name: _n, status: _st, createdAt: _c, deletedAt: _d, ...rest }: Provider) =>
  JSON.parse(JSON.stringify(withoutPlan(rest))) as Record<string, unknown>;

export function createPostgresProviders(db: Executor): ProviderRepository {
  const one = async (id: string) => (await db.select().from(providers).where(eq(providers.id, id)))[0];
  const publicOne = async (match: ReturnType<typeof eq>) => {
    const [row] = await db.select().from(providers).where(and(match, onSite()));
    return row ? toProvider(row) : null;
  };

  async function save(p: Provider): Promise<Provider> {
    await db
      .update(providers)
      .set({ name: p.name, status: p.status, data: dataOf(p) })
      .where(eq(providers.id, p.id));
    return p;
  }

  async function change(id: string, fn: (p: Provider) => Provider): Promise<Provider | null> {
    const row = await one(id);
    return row ? save(fn(toProvider(row))) : null;
  }

  // "name", then "name-2", "name-3"… (the same rule as the memory store).
  async function freeSlug(name: string): Promise<string> {
    const base = slugify(name, "provider");
    const taken = new Set(
      (
        await db
          .select({ slug: providers.slug })
          .from(providers)
          .where(or(eq(providers.slug, base), like(providers.slug, `${base}-%`)))
      ).map((r) => r.slug),
    );
    return uniqueSlug(base, (s) => taken.has(s));
  }

  return {
    async getById(id) {
      const row = await one(id);
      return row ? toProvider(row) : null;
    },
    async getBySlug(slug) {
      const [row] = await db.select().from(providers).where(eq(providers.slug, slug));
      return row ? toProvider(row) : null;
    },
    getPublicById(id) {
      return publicOne(eq(providers.id, id));
    },
    getPublicBySlug(slug) {
      return publicOne(eq(providers.slug, slug));
    },
    async listByStatus(status) {
      return (
        await db
          .select()
          .from(providers)
          .where(and(eq(providers.status, status), isNull(providers.deletedAt)))
      ).map(toProvider);
    },
    async listDeactivated() {
      return (
        await db.select().from(providers).where(isNotNull(providers.deletedAt)).orderBy(desc(providers.deletedAt))
      ).map(toProvider);
    },
    async create(input: ProviderInput) {
      const provider = newProvider(randomUUID(), await freeSlug(input.name), input, new Date().toISOString());
      await db.insert(providers).values({
        id: provider.id,
        slug: provider.slug,
        name: provider.name,
        status: provider.status,
        createdAt: new Date(provider.createdAt),
        data: dataOf(provider),
      });
      return provider;
    },
    review(id, decision) {
      return change(id, (p) => providerReviewed(p, decision));
    },
    update(id, changes) {
      return change(id, (p) => providerEdited(p, changes));
    },
    submitForVerification(id) {
      return change(id, (p) => providerSubmittedForVerification(p, new Date().toISOString()));
    },
    publish(id) {
      return change(id, (p) => providerPublished(p, new Date().toISOString()));
    },
    async anonymise(id) {
      const row = await one(id);
      if (!row) return;
      const p = anonymisedProvider(toProvider(row));
      await db
        .update(providers)
        .set({ name: p.name, slug: p.slug, data: dataOf(p) })
        .where(eq(providers.id, id));
    },
    async setDeleted(id, deletedAt) {
      await db
        .update(providers)
        .set({ deletedAt: deletedAt ? new Date(deletedAt) : null })
        .where(eq(providers.id, id));
    },
  };
}
