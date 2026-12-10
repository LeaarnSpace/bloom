import drawing from "./creative.min.svg";
import motion from "./creative.module.css";
import type { CardArt } from "./types";

// creative: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#ffe8e6" };
export default art;
