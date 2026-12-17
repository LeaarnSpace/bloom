import physical from "./physical";
import creative from "./creative";
import cognitive from "./cognitive";
import stem from "./stem";
import life_skills from "./life-skills";
import social_emotional from "./social-emotional";
import spiritual from "./spiritual";
import socio_cultural from "./socio-cultural";
import needs_physical from "./needs-physical";
import needs_sensory from "./needs-sensory";
import needs_cognitive from "./needs-cognitive";
import needs_seb from "./needs-seb";

export type { CardArt, Drawing } from "./types";

// One set of files per illustration (<key>.ts, .svg, .min.svg, .module.css), by category key.
export const interestArt = {
  physical,
  creative,
  cognitive,
  stem,
  "life-skills": life_skills,
  "social-emotional": social_emotional,
  spiritual,
  "socio-cultural": socio_cultural,
};

export const specialNeedsArt = {
  "physical-medical": needs_physical,
  sensory: needs_sensory,
  learning: needs_cognitive,
  neurodevelopmental: needs_seb,
};
