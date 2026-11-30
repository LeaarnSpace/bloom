import { readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { adImageVariants, cleanPicture, pictureSizes, UnreadableImageError } from "./index";

const demo = readFileSync(new URL("../../adapters-postgres/seed/sponsored-ad.jpg", import.meta.url));

describe("adImageVariants", () => {
  it("makes small WebP copies at each width", async () => {
    const v = await adImageVariants(demo);
    for (const [width, bytes] of [
      [882, v[882]],
      [1764, v[1764]],
    ] as const) {
      const meta = await sharp(bytes).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.width).toBe(width);
      expect(bytes.byteLength).toBeLessThan(demo.byteLength / 4);
    }
  });

  it("rejects files that aren't pictures", async () => {
    await expect(adImageVariants(new TextEncoder().encode("not an image"))).rejects.toBeInstanceOf(
      UnreadableImageError,
    );
  });
});

describe("cleanPicture", () => {
  it("removes GPS and camera details and saves WebP", async () => {
    // A photo carrying a location, as phones save them.
    const withGps = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#c33" } })
      .jpeg()
      .withExif({ IFD0: { Make: "PhoneCo", Model: "X1" }, IFD3: { GPSLatitude: "6/1 27/1 0/1", GPSLatitudeRef: "N" } })
      .toBuffer();
    expect((await sharp(withGps).metadata()).exif).toBeDefined();

    const cleaned = await cleanPicture(withGps);
    const meta = await sharp(cleaned).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(meta.icc).toBeUndefined();
    expect(Buffer.from(cleaned).includes("PhoneCo")).toBe(false);
  });

  it("makes the requested sizes without enlarging", async () => {
    const small = await sharp({ create: { width: 200, height: 100, channels: 3, background: "#3c3" } })
      .png()
      .toBuffer();
    const sizes = await pictureSizes(small, [160, 320]);
    expect((await sharp(sizes[160]).metadata()).width).toBe(160);
    expect((await sharp(sizes[320]).metadata()).width).toBe(200);
  });
});
