import drawing from "./physical.min.svg";
import motion from "./physical.module.css";
import type { CardArt } from "./types";

// physical: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#eef6dc" };
export default art;
