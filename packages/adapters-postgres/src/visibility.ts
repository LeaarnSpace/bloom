import { FRAUD_RISKS } from "@bloom/core";
import { and, inArray, isNull, notExists, sql, type SQL } from "drizzle-orm";
import { providers, users } from "./schema";

/**
 * The provider is on the public site: not deactivated, and none of its
 * accounts is suspected of fraud (core isHiddenFromSite). For queries that
 * read from providers.
 */
export const onSite = (): SQL =>
  and(
    isNull(providers.deletedAt),
    notExists(
      sql`(select 1 from ${users} where ${users.providerId} = ${providers.id} and ${inArray(users.riskStatus, [...FRAUD_RISKS])})`,
    ),
  )!;
