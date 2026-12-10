import drawing from "./needs-physical.min.svg";
import motion from "./needs-physical.module.css";
import type { CardArt } from "./types";

// needs-physical: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#fdeee6" };
export default art;
