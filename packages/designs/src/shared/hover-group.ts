// Marks the element whose hover drives a card's hover effects (text morph,
// cursor glow). On touch screens a tap does the same (TAPPED_ATTR, set by
// <TapHover>), so CSS selects `[data-hover-group]:is(:hover, [data-tapped])`. Spread it on that element: <article {...hoverGroup}>.
//
// It's an attribute rather than a class so components with their own CSS
// modules can all react to the same hover. The marked element should not move
// on hover (a tilting card is marked on its still outer box), so the hover
// doesn't flicker at the edges.
export const HOVER_GROUP_ATTR = "data-hover-group";
export const hoverGroup = { [HOVER_GROUP_ATTR]: "" } as const;

/** Set on the hover group a touch screen last tapped (see TapHover). */
export const TAPPED_ATTR = "data-tapped";
