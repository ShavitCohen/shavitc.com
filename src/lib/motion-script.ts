/** Pre-paint gate. Also rehydrates merged ids so those entries stay open. */
export const MOTION_SCRIPT =
  '(()=>{try{const h=document.documentElement;if(matchMedia("(prefers-reduced-motion: no-preference)").matches){h.setAttribute("data-motion","full");const c=()=>{h.hasAttribute("data-hydrated")||h.removeAttribute("data-motion")};setTimeout(c,3e3);addEventListener("error",c,{once:true})}const r=localStorage.getItem("shavitc:merged:v1");if(r){const a=JSON.parse(r);if(Array.isArray(a))h.setAttribute("data-merged",a.filter(i=>typeof i==="string").join(" "))}}catch(e){}})()';

export const MOTION_SCRIPT_SHA256 =
  "sha256-SMmX4jQeNxM/b0+fTx1q9hW12cdlHFBY1KIYnV9fASo=";
