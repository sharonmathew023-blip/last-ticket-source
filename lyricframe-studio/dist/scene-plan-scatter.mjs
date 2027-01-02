// Deterministic placement of reusable AI-designed box definitions. No hardcoded scene templates.
export function scatterInstances(spec){
 let seed=spec.seed>>>0;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const [x0,z0,x1,z1]=spec.region,avoid=spec.avoid,result=[];
 for(let i=0;i<spec.count*12&&result.length<spec.count;i++){
  const x=x0+(x1-x0)*random(),z=z0+(z1-z0)*random();
  if(avoid&&x>=avoid[0]&&x<=avoid[2]&&z>=avoid[1]&&z<=avoid[3])continue;
  const s=spec.scale[0]+(spec.scale[1]-spec.scale[0])*random();
  result.push({position:[x,spec.y,z],rotation:[0,random()*Math.PI*2,0],scale:[s,s,s]});
 }
 return result;
}
