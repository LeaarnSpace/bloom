import drawing from "./socio-cultural.min.svg";
import motion from "./socio-cultural.module.css";
import type { CardArt } from "./types";

// socio-cultural: the drawing, its hover motion, and the card colour that suits it.
const art: CardArt = { drawing, motion: motion.root, hover: "#e3f1fa" };
export default art;
