import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, isNotNull, isNull, like, or, sql } from "drizzle-orm";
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
import type { Database, Executor } from "./client";
import { providers } from "./schema";
import { unique, inStatusOrder } from "./order";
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

export function createPostgresProviders(db: Database): ProviderRepository {
  const one = async (id: string) => (await db.select().from(providers).where(eq(providers.id, id)))[0];
  const publicOne = async (match: ReturnType<typeof eq>) => {
    const [row] = await db.select().from(providers).where(and(match, onSite()));
    return row ? toProvider(row) : null;
  };

  async function save(tx: Executor, p: Provider): Promise<Provider> {
    await tx
      .update(providers)
      .set({ name: p.name, status: p.status, data: dataOf(p) })
      .where(eq(providers.id, p.id));
    return p;
  }

  // Read, change and write back inside one transaction with the row locked, so
  // two changes at once can't overwrite each other.
  function change(id: string, fn: (p: Provider) => Provider): Promise<Provider | null> {
    return db.transaction(async (tx) => {
      const [row] = await tx.select().from(providers).where(eq(providers.id, id)).for("update");
      return row ? save(tx, fn(toProvider(row))) : null;
    });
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
    async getPublicByIds(ids) {
      const wanted = unique(ids);
      if (!wanted.length) return new Map();
      const rows = await db
        .select()
        .from(providers)
        .where(and(inArray(providers.id, wanted), onSite()));
      return new Map(rows.map((r) => [r.id, toProvider(r)]));
    },
    async existingIds(ids) {
      const wanted = unique(ids);
      if (!wanted.length) return new Set();
      const rows = await db.select({ id: providers.id }).from(providers).where(inArray(providers.id, wanted));
      return new Set(rows.map((r) => r.id));
    },
    async listByStatus(status) {
      return (
        await db
          .select()
          .from(providers)
          .where(and(eq(providers.status, status), isNull(providers.deletedAt)))
      ).map(toProvider);
    },
    async listByStatuses(statuses) {
      const wanted = unique(statuses);
      if (!wanted.length) return [];
      const rows = await db
        .select()
        .from(providers)
        .where(and(inArray(providers.status, wanted), isNull(providers.deletedAt)));
      return inStatusOrder(rows.map(toProvider), wanted);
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
      await db.transaction(async (tx) => {
        const [row] = await tx.select().from(providers).where(eq(providers.id, id)).for("update");
        if (!row) return;
        const p = anonymisedProvider(toProvider(row));
        await tx
          .update(providers)
          .set({ name: p.name, slug: p.slug, data: dataOf(p) })
          .where(eq(providers.id, id));
      });
    },
    async setDeleted(id, deletedAt) {
      await db
        .update(providers)
        .set({ deletedAt: deletedAt ? new Date(deletedAt) : null })
        .where(eq(providers.id, id));
    },
    // The state and area are both inside `data` (`city`, `area`).
    async renameArea(state, from, to) {
      const rows = await db
        .update(providers)
        .set({ data: sql`jsonb_set(${providers.data}, '{area}', to_jsonb(${to}::text))` })
        .where(and(sql`${providers.data}->>'city' = ${state}`, sql`lower(${providers.data}->>'area') = lower(${from})`))
        .returning({ id: providers.id });
      return rows.length;
    },
  };
}
