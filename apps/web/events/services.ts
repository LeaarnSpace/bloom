import type { AdServices, EventServices } from "@bloom/core";
import { app } from "@/services";

// What's on (events and ads) lives in Postgres, on the same pool as the rest
// of bloom.ng; demo data in memory without a database (packages/services).
// Created on first use, so building never needs a database.
export const services = (): EventServices => app.events();

export const adServices = (): AdServices => app.ads();

// Event pictures (Bloom's copies). Read here only where there's no public
// bucket (local development); otherwise pages load them from the CDN.
export const eventPictureFiles = () => app.eventPictures().files;
