/**
 * Pre-paint gate: sets `data-motion="full"` when the visitor has not asked
 * for reduced motion. If the app has not hydrated within 3s (or a script
 * fails), the attribute is removed so every section stays in its static,
 * fully readable layout.
 */
export const MOTION_SCRIPT =
  '(()=>{try{const h=document.documentElement;if(matchMedia("(prefers-reduced-motion: no-preference)").matches){h.setAttribute("data-motion","full");const c=()=>{h.hasAttribute("data-hydrated")||h.removeAttribute("data-motion")};setTimeout(c,3e3);addEventListener("error",c,{once:true})}}catch(e){}})()';
