/** A static image import (Next's StaticImageData). */
export interface Drawing {
  src: string;
  width: number;
  height: number;
}

/**
 * A card illustration (Figma node 2576:53971): `drawing` is its optimised SVG
 * file (<key>.min.svg, from build.mjs), `motion` the class whose keyframes move
 * its parts while the card is hovered, and `hover` the card colour that suits it.
 */
export interface CardArt {
  drawing: Drawing;
  motion?: string;
  hover?: string;
}
