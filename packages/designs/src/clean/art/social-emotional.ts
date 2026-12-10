import drawing from "./social-emotional.min.svg";
import motion from "./social-emotional.module.css";
import type { CardArt } from "./types";

// social-emotional: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#fde8ef" };
export default art;
