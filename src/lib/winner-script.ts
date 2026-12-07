/**
 * Pre-paint gate: if this visitor already completed the game, mark the
 * document so the locked 0/12 fact UI never paints. Keep this string free of
 * winners copy (that stays in the lazy Player 1 chunk).
 */
export const WINNER_SCRIPT =
  '(()=>{try{const h=document.documentElement;const r=localStorage.getItem("shavitc:game-winner");if(!r)return;const o=JSON.parse(r);if(o.v!==1||typeof o.time!=="number"||!isFinite(o.time))return;h.setAttribute("data-winner","on");const s=Math.max(0,Math.floor(o.time));const t=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");h.setAttribute("data-winner-time",t);h.style.setProperty("--winner-time",JSON.stringify(" · "+t))}catch(e){}})()';
