// `node --import ./resolve-ts.mjs`: lets the db scripts load workspace
// TypeScript (@bloom/core and the memory seed) whose imports leave out ".ts".
import { register } from "node:module";
import { isMainThread } from "node:worker_threads";

if (isMainThread) register(import.meta.url);

export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (error) {
    if (error?.code !== "ERR_MODULE_NOT_FOUND" || !/^\.\.?\//.test(specifier)) throw error;
    return next(`${specifier}.ts`, context);
  }
}
