"use server";

import { revalidatePath } from "next/cache";
import { saveDesignChoice } from "@bloom/designs/server";

export async function setDesign(formData: FormData) {
  await saveDesignChoice(formData);
  revalidatePath("/", "layout");
}
