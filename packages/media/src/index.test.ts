import { readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  adImageVariants,
  asJpeg,
  cleanPicture,
  coverJpeg,
  cropPicture,
  pictureSizes,
  UnreadableImageError,
} from "./index";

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

describe("JPEG copies", () => {
  const clear = () =>
    sharp({ create: { width: 300, height: 100, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });

  it("fills the box exactly, from WebP", async () => {
    const out = await coverJpeg(await clear().webp().toBuffer(), { width: 120, height: 63 });
    expect(await sharp(out).metadata()).toMatchObject({ format: "jpeg", width: 120, height: 63 });
  });

  it("turns see-through parts white", async () => {
    const out = await asJpeg(await clear().png().toBuffer());
    expect(await sharp(out).metadata()).toMatchObject({ format: "jpeg", width: 300, height: 100 });
    expect((await sharp(out).raw().toBuffer())[0]).toBeGreaterThan(250);
  });
});

describe("cropPicture", () => {
  // A square banner: red, with a blue square in the middle.
  const square = () =>
    sharp({ create: { width: 600, height: 600, channels: 3, background: "#d00" } })
      .composite([
        {
          input: { create: { width: 200, height: 200, channels: 3, background: "#00d" } },
          left: 200,
          top: 200,
        },
      ])
      .png()
      .toBuffer();
  const pixel = async (bytes: Uint8Array, x: number, y: number) => {
    const { data, info } = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
    const i = (y * info.width + x) * info.channels;
    return [data[i]!, data[i + 1]!, data[i + 2]!];
  };

  it("crops an area inside the picture to the box's size", async () => {
    const out = await cropPicture(
      await square(),
      { x: 333, y: 333, width: 334, height: 334 },
      { width: 100, height: 100 },
    );
    expect(await sharp(out).metadata()).toMatchObject({ format: "webp", width: 100, height: 100 });
    expect((await pixel(out, 50, 50))[2]).toBeGreaterThan(150); // all blue
  });

  it("shows all of a square picture in a wide box, with a blurred fill at the sides", async () => {
    // The whole picture centred in a 3:1 box: the area is 3 pictures wide.
    const out = await cropPicture(
      await square(),
      { x: -1000, y: 0, width: 3000, height: 1000 },
      { width: 300, height: 100 },
    );
    expect(await sharp(out).metadata()).toMatchObject({ width: 300, height: 100 });
    const [r, , b] = await pixel(out, 150, 50); // the blue middle of the picture, in the middle
    expect(b).toBeGreaterThan(150);
    expect(r).toBeLessThan(100);
    const side = await pixel(out, 10, 50); // the fill: a blurred copy, not black or white
    expect(side.reduce((a, c) => a + c)).toBeGreaterThan(60);
    expect(side.every((c) => c > 240)).toBe(false);
  });
});
