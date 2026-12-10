import drawing from "./stem.min.svg";
import motion from "./stem.module.css";
import type { CardArt } from "./types";

// stem: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#e0f7f0" };
export default art;
