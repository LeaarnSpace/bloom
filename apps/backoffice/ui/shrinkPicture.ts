// Pictures over this are shrunk in the browser before upload, so two fit in
// one save (server actions take bodies up to 4 MB, and Vercel won't go much
// higher). The server keeps a 1280px copy anyway, so nothing visible is lost.
const TARGET_BYTES = 1.5 * 1024 * 1024;
// Tried in turn until the picture is small enough (the last is kept regardless).
const ATTEMPTS = [
  { longSide: 2560, quality: 0.88 },
  { longSide: 2048, quality: 0.82 },
  { longSide: 1600, quality: 0.78 },
];

/** A JPEG of the picture under TARGET_BYTES where possible; the file itself when small, or unreadable here. */
export async function shrinkPicture(file: File): Promise<File> {
  if (file.size <= TARGET_BYTES || !file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    let best: Blob | null = null;
    for (const { longSide, quality } of ATTEMPTS) {
      const scale = Math.min(1, longSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      best = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
      if (best && best.size <= TARGET_BYTES) break;
    }
    bitmap.close();
    if (!best || best.size >= file.size) return file;
    return new File([best], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
