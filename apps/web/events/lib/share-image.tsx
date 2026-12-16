import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BLOOM_ICON_SVG, croppedIconSvg, iconSrc } from "@bloom/brand-icon/icon-svg";
import type { BloomEvent } from "@bloom/core";
import { asJpeg, coverJpeg } from "@bloom/media";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { pastelFor } from "./art";
import { SHARE_IMAGE } from "@/lib/share-preview";
import type { PeriodText } from "./periods";
import { shareDetails, type ShareDetails } from "./share";
import { loadEventPicture } from "./share-picture";

// The preview pictures drawn on request, for events and activities. One's own:
// its photo, with the dates, location and price under it. One Bloom look for both designs, since a shared link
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

/** An event's picture: its photo, with its dates, location and price. */
export async function shareImage(event: BloomEvent): Promise<Uint8Array> {
  return detailsImage({
    photo: await loadEventPicture(event),
    colour: pastelFor(event.id),
    details: shareDetails(event),
  });
}

/** A photo with the dates, location and price under it; events and activities. */
export async function detailsImage({
  photo: bytes,
  colour,
  details: { dates, place, price },
}: {
  photo?: Uint8Array;
  /** Behind the Bloom logo when there's no photo. */
  colour: string;
  details: ShareDetails;
}): Promise<Uint8Array> {
  // A picture that can't be read counts as none.
  const photo = bytes && (await coverJpeg(bytes, PHOTO).catch(() => undefined));

  return draw(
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
          background: colour,
        }}
      >
        {photo ? <img src={jpegUrl(photo)} {...PHOTO} alt="" /> : <Logo height={150} />}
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
          {dates && <Detail label="DATES" value={dates} />}
          {place && <Detail label="LOCATION" value={place} />}
          <Detail label="PRICE" value={price} />
        </div>
      </div>
    </div>,
  );
}

/** The picture for what's on today, this week, this weekend or this month, with its dates. */
export const periodImage = ({ when, range }: PeriodText) =>
  artworkImage({ lead: "Fun events for kids", headline: when, line: range });

/** Three lines of words on Bloom's artwork. */
export async function artworkImage({ lead, headline, line }: { lead: string; headline: string; line: string }) {
  const art = await (artwork ??= readFile(join(process.cwd(), "events/images/share-artwork.jpg")));
  return draw(
    <div style={{ display: "flex", width: "100%", height: "100%", color: INK, fontFamily: "Manrope" }}>
      <img src={jpegUrl(art)} {...SHARE_IMAGE} style={{ position: "absolute" }} alt="" />
      <div style={{ position: "absolute", left: 72, bottom: 68, width: 560, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 40, letterSpacing: -1 }}>{lead}</div>
        <div style={{ marginTop: 4, fontSize: headlineSize(headline), letterSpacing: -3, lineHeight: 1.04 }}>
          {headline}
        </div>
        <div style={{ marginTop: 28, fontSize: 38, letterSpacing: -0.5 }}>{line}</div>
      </div>
    </div>,
  );
}
// Long names (a provider's) are drawn smaller, to stay on three lines.
const headlineSize = (text: string) => (text.length <= 14 ? 88 : text.length <= 28 ? 72 : 56);
let artwork: Promise<Buffer> | undefined;

const jpegUrl = (bytes: Uint8Array) => `data:image/jpeg;base64,${Buffer.from(bytes).toString("base64")}`;

async function draw(picture: ReactElement): Promise<Uint8Array> {
  const [manrope, naira] = await loadFonts();
  const png = new ImageResponse(picture, {
    ...SHARE_IMAGE,
    fonts: [
      { name: "Manrope", data: manrope, weight: 700 },
      { name: "Naira", data: naira, weight: 700 },
    ],
  });
  // JPEG: a photo as PNG is over WhatsApp's size limit for previews.
  return asJpeg(new Uint8Array(await png.arrayBuffer()));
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
