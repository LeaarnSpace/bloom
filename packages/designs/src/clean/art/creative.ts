import markup from "./creative.markup";
import motion from "./creative.module.css";
import type { CardArt } from "./types";

// creative: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { markup, motion: motion.root, hover: "#ffe8e6" };
export default art;
