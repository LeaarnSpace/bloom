import markup from "./stem.markup";
import motion from "./stem.module.css";
import type { CardArt } from "./types";

// stem: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { markup, motion: motion.root, hover: "#e0f7f0" };
export default art;
