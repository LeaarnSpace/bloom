import { randomUUID } from "node:crypto";
import { eq, like, or } from "drizzle-orm";
import { slugify, type Provider, type ProviderInput, type ProviderRepository } from "@bloom/core";
import type { Executor } from "./client";
import { providers } from "./schema";

type Row = typeof providers.$inferSelect;

// Columns win over `data` for the fields they hold. A provider's plan used to
// be kept in `data` too; it's in provider_subscriptions now, so any old copy is
// dropped (and goes from the row on the next save).
const toProvider = (r: Row): Provider => ({
  ...withoutPlan(r.data as Omit<Provider, "id" | "slug" | "name" | "status" | "createdAt">),
  id: r.id,
  slug: r.slug,
  name: r.name,
  status: r.status as Provider["status"],
  createdAt: r.createdAt.toISOString(),
});

const withoutPlan = <T extends object>(data: T): T => {
  const { plan: _plan, ...rest } = data as T & { plan?: unknown };
  return rest as T;
};

// Stored as JSON: drop undefined so "cleared" fields really disappear.
const dataOf = ({ id: _i, slug: _s, name: _n, status: _st, createdAt: _c, ...rest }: Provider) =>
  JSON.parse(JSON.stringify(withoutPlan(rest))) as Record<string, unknown>;

export function createPostgresProviders(db: Executor): ProviderRepository {
  const one = async (id: string) => (await db.select().from(providers).where(eq(providers.id, id)))[0];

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
    const base = slugify(name) || "provider";
    const taken = new Set(
      (
        await db
          .select({ slug: providers.slug })
          .from(providers)
          .where(or(eq(providers.slug, base), like(providers.slug, `${base}-%`)))
      ).map((r) => r.slug),
    );
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    return slug;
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
    async listByStatus(status) {
      return (await db.select().from(providers).where(eq(providers.status, status))).map(toProvider);
    },
    async create(input: ProviderInput) {
      const provider: Provider = {
        ...input,
        id: randomUUID(),
        slug: await freeSlug(input.name),
        status: "pending",
        createdAt: new Date().toISOString(),
      };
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
      return change(id, (p) => ({ ...p, status: decision.status, reviewNote: decision.note }));
    },
    update(id, changes) {
      return change(id, (p) => ({ ...p, ...changes }));
    },
    submitForVerification(id) {
      return change(id, (p) => ({
        ...p,
        status: "pending",
        reviewNote: undefined,
        verificationSubmittedAt: new Date().toISOString(),
      }));
    },
    publish(id) {
      return change(id, (p) => (p.publishedAt ? p : { ...p, publishedAt: new Date().toISOString() }));
    },
    async remove(id) {
      await db.delete(providers).where(eq(providers.id, id));
    },
  };
}
