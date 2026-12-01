/**
 * A card illustration (Figma node 2576:53971), drawn inline so its parts can
 * move: `motion` is the class whose keyframes animate them while the card is
 * hovered, and `hover` the card colour that suits the picture.
 */
export interface CardArt {
  markup: string;
  motion?: string;
  hover?: string;
}
