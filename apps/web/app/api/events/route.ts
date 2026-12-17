import { createEventsHandler } from "@bloom/tracking/server";
import { services } from "@/services";

export const POST = createEventsHandler(services);
