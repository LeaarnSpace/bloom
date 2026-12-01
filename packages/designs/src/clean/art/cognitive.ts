import markup from "./cognitive.markup";
import motion from "./cognitive.module.css";
import type { CardArt } from "./types";

// cognitive: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { markup, motion: motion.root, hover: "#e9ecf8" };
export default art;
