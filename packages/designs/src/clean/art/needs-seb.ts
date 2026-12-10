import drawing from "./needs-seb.min.svg";
import motion from "./needs-seb.module.css";
import type { CardArt } from "./types";

// needs-seb: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#fde8ea" };
export default art;
