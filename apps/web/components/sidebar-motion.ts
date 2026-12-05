// How sidebar content follows folding. The mark, icons and avatar stay put in a 40px column that is
// the whole folded width. The sidebar clips its content, so the width itself reveals and hides it
// like a curtain; the pieces below only add a fade on top, with no waiting for the width.
// All of them are transitions, so a toggle in mid-flight carries on from where things are.

const ease = "ease-[cubic-bezier(0.23,1,0.32,1)]";

// Labels fade in with the opening width and out a little faster than it closes.
export const sidebarLabel = `whitespace-nowrap transition-opacity duration-200 delay-50 ${ease} group-data-folded/side:opacity-0 group-data-folded/side:delay-0 group-data-folded/side:duration-100 motion-reduce:transition-none`;

// Blocks with no folded form (the card, Docs) also settle from 97% scale toward their corner, and
// turn invisible once faded out, so they can't be clicked or tabbed to while folded.
export const sidebarBlock = `transition-[opacity,scale,visibility] duration-250 delay-50 ${ease} group-data-folded/side:invisible group-data-folded/side:scale-97 group-data-folded/side:opacity-0 group-data-folded/side:delay-0 group-data-folded/side:duration-150 motion-reduce:transition-[opacity,visibility]`;
