import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BLOOM_ICON_SVG, croppedIconSvg, iconSrc } from "@bloom/brand-icon/icon-svg";
import type { BloomEvent } from "@bloom/core";
import { asJpeg, coverJpeg } from "@bloom/media";
import { ImageResponse } from "next/og";
import { pastelFor } from "./art";
import { SHARE_IMAGE, shareDetails } from "./share";
import { loadEventPicture } from "./share-picture";

// The preview picture for a shared event: its photo, with the dates, location
// and price under it. One Bloom look for both designs, since a shared link
// belongs to neither. The title isn't drawn: apps print it under the picture.

const INK = "#0e1b34";
const MUTED = "#4a4d6a";
const PAGE = "#fffcee";
/** The event page cover's shape (EVENT_IMAGE_SHAPES.page), so the chosen crop fits exactly. */
const PHOTO = { width: SHARE_IMAGE.width, height: 390 };

const font = (file: string) => readFile(join(process.cwd(), "events/fonts", file));
// Manrope has no ₦, so that one sign comes from Inter (a file with nothing else in it).
let fonts: Promise<[Buffer, Buffer]> | undefined;
const loadFonts = () => (fonts ??= Promise.all([font("Manrope-Bold.ttf"), font("Inter-Bold-naira.ttf")]));

export async function shareImage(event: BloomEvent): Promise<Uint8Array> {
  const [bytes, [manrope, naira]] = await Promise.all([loadEventPicture(event), loadFonts()]);
  // A picture that can't be read counts as none.
  const photo = bytes && (await coverJpeg(bytes, PHOTO).catch(() => undefined));
  const { dates, place, price } = shareDetails(event);

  const card = new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: PAGE,
        color: INK,
        fontFamily: "Manrope, Naira",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...PHOTO,
          background: pastelFor(event.id),
        }}
      >
        {photo ? (
          <img src={`data:image/jpeg;base64,${Buffer.from(photo).toString("base64")}`} {...PHOTO} alt="" />
        ) : (
          <Logo height={150} />
        )}
        {photo && (
          <div
            style={{
              position: "absolute",
              top: 28,
              right: 32,
              display: "flex",
              padding: "14px 24px",
              borderRadius: 999,
              background: "#ffffff",
            }}
          >
            <Logo height={40} />
          </div>
        )}
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "0 48px" }}>
        <div style={{ display: "flex", flex: 1, gap: 36 }}>
          <Detail label="DATES" value={dates} />
          {place && <Detail label="LOCATION" value={place} />}
          <Detail label="PRICE" value={price} />
        </div>
      </div>
    </div>,
    {
      ...SHARE_IMAGE,
      fonts: [
        { name: "Manrope", data: manrope, weight: 700 },
        { name: "Naira", data: naira, weight: 700 },
      ],
    },
  );
  // JPEG: a photo as PNG is over WhatsApp's size limit for previews.
  return asJpeg(new Uint8Array(await card.arrayBuffer()));
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <div style={{ color: MUTED, fontSize: 24, fontWeight: 700, letterSpacing: 2 }}>{label}</div>
      <div
        style={{
          display: "block",
          marginTop: 8,
          fontSize: 46,
          fontWeight: 700,
          letterSpacing: -1,
          lineHeight: 1.15,
          lineClamp: 2,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function Logo({ height }: { height: number }) {
  const svg = croppedIconSvg(BLOOM_ICON_SVG);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: height * 0.3 }}>
      <img src={iconSrc(svg)} width={height * 1.159} height={height} alt="" />
      <div style={{ color: "#000000", fontSize: height * 0.9, fontWeight: 700, letterSpacing: -1, lineHeight: 1 }}>
        Bloom
      </div>
    </div>
  );
}
