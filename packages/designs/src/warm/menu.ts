import type { MenuClasses } from "../shared/menu";
import m from "./menu.module.css";

/** Warm's look for the phone menu, shared by the home page and What's on. */
export const warmMenu = {
  root: m.sheet,
  open: m.iconButton,
  close: m.iconButton,
  button: m.action,
} satisfies MenuClasses;
