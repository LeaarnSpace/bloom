import drawing from "./needs-cognitive.min.svg";
import motion from "./needs-cognitive.module.css";
import type { CardArt } from "./types";

// needs-cognitive: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#fbeaf2" };
export default art;
