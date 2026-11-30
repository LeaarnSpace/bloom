import { toNextJsHandler } from "@bloom/auth-staff/next";
import { staffAuth } from "@/lib/staff-auth";
//
// Google redirects back here (/api/auth/callback/google).
export const { GET, POST } = toNextJsHandler(staffAuth);
