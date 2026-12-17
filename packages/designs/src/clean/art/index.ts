import type { CategorySlug } from "@bloom/core";
import physical from "./physical.min.svg";
import physicalMotion from "./physical.module.css";
import creative from "./creative.min.svg";
import creativeMotion from "./creative.module.css";
import cognitive from "./cognitive.min.svg";
import cognitiveMotion from "./cognitive.module.css";
import stem from "./stem.min.svg";
import stemMotion from "./stem.module.css";
import lifeSkills from "./life-skills.min.svg";
import lifeSkillsMotion from "./life-skills.module.css";
import socialEmotional from "./social-emotional.min.svg";
import socialEmotionalMotion from "./social-emotional.module.css";
import spiritual from "./spiritual.min.svg";
import spiritualMotion from "./spiritual.module.css";
import socioCultural from "./socio-cultural.min.svg";
import socioCulturalMotion from "./socio-cultural.module.css";
import needsPhysical from "./needs-physical.min.svg";
import needsPhysicalMotion from "./needs-physical.module.css";
import needsSensory from "./needs-sensory.min.svg";
import needsSensoryMotion from "./needs-sensory.module.css";
import needsCognitive from "./needs-cognitive.min.svg";
import needsCognitiveMotion from "./needs-cognitive.module.css";
import needsSeb from "./needs-seb.min.svg";
import needsSebMotion from "./needs-seb.module.css";
import type { CardArt } from "./types";

export type { CardArt, Drawing } from "./types";

// One set of files per illustration (<file>.svg, .min.svg, .module.css): the
// drawing, its hover motion, and the card colour that suits it, by category.
export const categoryArt: Record<CategorySlug, CardArt> = {
  physical: { drawing: physical, motion: physicalMotion.root, hover: "#eef6dc" },
  creative: { drawing: creative, motion: creativeMotion.root, hover: "#ffe8e6" },
  cognitive: { drawing: cognitive, motion: cognitiveMotion.root, hover: "#e9ecf8" },
  stem: { drawing: stem, motion: stemMotion.root, hover: "#e0f7f0" },
  "life-skills": { drawing: lifeSkills, motion: lifeSkillsMotion.root, hover: "#fdece2" },
  "social-emotional": { drawing: socialEmotional, motion: socialEmotionalMotion.root, hover: "#fde8ef" },
  spiritual: { drawing: spiritual, motion: spiritualMotion.root, hover: "#efe8fd" },
  "socio-cultural": { drawing: socioCultural, motion: socioCulturalMotion.root, hover: "#e3f1fa" },
  "physical-medical": { drawing: needsPhysical, motion: needsPhysicalMotion.root, hover: "#fdeee6" },
  sensory: { drawing: needsSensory, motion: needsSensoryMotion.root, hover: "#efe8fc" },
  learning: { drawing: needsCognitive, motion: needsCognitiveMotion.root, hover: "#fbeaf2" },
  neurodevelopmental: { drawing: needsSeb, motion: needsSebMotion.root, hover: "#fde8ea" },
};
