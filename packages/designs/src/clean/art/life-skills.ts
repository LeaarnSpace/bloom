import drawing from "./life-skills.min.svg";
import motion from "./life-skills.module.css";
import type { CardArt } from "./types";

// life-skills: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#fdece2" };
export default art;
