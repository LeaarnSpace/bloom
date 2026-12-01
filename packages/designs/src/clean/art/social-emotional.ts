import markup from "./social-emotional.markup";
import motion from "./social-emotional.module.css";
import type { CardArt } from "./types";

// social-emotional: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { markup, motion: motion.root, hover: "#fde8ef" };
export default art;
