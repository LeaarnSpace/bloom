import markup from "./spiritual.markup";
import motion from "./spiritual.module.css";
import type { CardArt } from "./types";

// spiritual: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { markup, motion: motion.root, hover: "#efe8fd" };
export default art;
