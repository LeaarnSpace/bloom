/**
 * Clean-up after the record has changed (old pictures, crops): a failure there
 * never undoes the change, so it's logged as `what` rather than thrown.
 */
export async function quietly(work: Promise<void>, what: string) {
  try {
    await work;
  } catch (error) {
    console.error(what, error);
  }
}
