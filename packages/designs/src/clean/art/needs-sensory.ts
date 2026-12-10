import drawing from "./needs-sensory.min.svg";
import motion from "./needs-sensory.module.css";
import type { CardArt } from "./types";

// needs-sensory: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#efe8fc" };
export default art;
