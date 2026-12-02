/**
 * Pre-paint gate: sets `data-motion="full"` when motion is allowed (the same
 * rule as src/lib/motion-pref.ts: the visitor's saved choice, else the system
 * setting). It has no timeouts and no error listeners, so a failing third-party
 * script can never switch the motion off. The static layout is the default
 * markup; the scroll scenes are added by JS only.
 */
export const MOTION_SCRIPT =
  '(()=>{try{const h=document.documentElement;let c=null;try{c=localStorage.getItem("shavitc:motion")}catch(e){}const on=c==="on"||(c!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches);if(on)h.setAttribute("data-motion","full")}catch(e){}})()';
