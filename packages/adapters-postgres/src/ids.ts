// Ids are bigints; anything else can't match a row (callers answer "not found").
export const toId = (id: string) => (/^\d{1,18}$/.test(id) ? Number(id) : null);
