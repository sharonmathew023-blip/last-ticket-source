// Shared validation for explicitly supported versions. Imported plans are never executable.
export const PLAN_LIMITS=Object.freeze({chars:1500000,seconds:900,shots:60,boxesPerShot:400,boxesTotal:6000,definitions:120,instancesPerShot:40,expandedBoxesPerShot:800,expandedBoxesTotal:24000});
export const need=(ok,msg)=>{if(!ok)throw Error(msg)};
export const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
export const fields=(v,allowed,at)=>{
 need(plain(v),at+'must be an object');
 for(const key of Object.keys(v))need(allowed.includes(key),at+'unknown field '+JSON.stringify(key));
};
export const num3=(v,min,max)=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max);
export const hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
export const finite=n=>typeof n==='number'&&Number.isFinite(n);
export const validTime=n=>finite(n)&&n>=0&&n<=PLAN_LIMITS.seconds;
export const label=(v,at)=>need(typeof v==='string'&&v.trim().length>0&&v.length<=80,at+'name must be 1 to 80 characters');
export const identifier=(v,at)=>need(typeof v==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(v)&&!['constructor','prototype','__proto__'].includes(v),at+'id must be 1–64 letters, digits, underscores or hyphens (start with a letter)');
