import markup from "./needs-cognitive.markup";
import motion from "./needs-cognitive.module.css";
import type { CardArt } from "./types";

// needs-cognitive: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { markup, motion: motion.root, hover: "#fbeaf2" };
export default art;
