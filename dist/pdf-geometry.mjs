// All source locations use PDF user space -> scale-1 display viewport. Reading
// coordinates are separate: orthogonal page text is made horizontal for parsing.
export const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const bounds=ps=>{const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)];};
const finiteMatrix=m=>Array.isArray(m)&&m.length===6&&m.every(Number.isFinite);
export function readingRotation(items,fallback=0){
 const weights=new Map();
 for(const i of items){if(!i.str?.trim()||!finiteMatrix(i.transform)||i.dir==='ttb')continue;const a=(Math.atan2(i.transform[1],i.transform[0])*180/Math.PI+360)%360,r=(Math.round(a/90)*90)%360;if(Math.min(Math.abs(a-r),360-Math.abs(a-r))>1)continue;weights.set(r,(weights.get(r)||0)+i.str.trim().length);}
 return [...weights].sort((a,b)=>b[1]-a[1]||(a[0]===fallback?-1:1))[0]?.[0]??fallback;
}
export function textGeometry(item,style,reading,display){
 const t=item.transform;if(!finiteMatrix(t))return null;
 const len=Math.hypot(t[0],t[1]);if(!len)return null;
 const u=[t[0]/len,t[1]/len],fontHeight=Math.hypot(t[2],t[3])||item.height||12,upLen=Math.hypot(t[2],t[3]),up=upLen?[t[2]/upLen,t[3]/upLen]:[-u[1],u[0]];
 const asc=Number.isFinite(style?.ascent)?style.ascent:.8,desc=Number.isFinite(style?.descent)?style.descent:-.2;
 const width=Number.isFinite(item.width)?item.width:0,origin=[t[4],t[5]],end=[origin[0]+u[0]*width,origin[1]+u[1]*width];
 const pdfQuad=[origin,end].flatMap(p=>[[p[0]+up[0]*fontHeight*asc,p[1]+up[1]*fontHeight*asc],[p[0]+up[0]*fontHeight*desc,p[1]+up[1]*fontHeight*desc]]),quad=pdfQuad.map(p=>point(display.transform,...p)),readingBox=bounds(pdfQuad.map(p=>point(reading.transform,...p)));
 const box=bounds(quad),base=point(reading.transform,...origin),last=point(reading.transform,...end),advance=point(reading.transform,origin[0]+u[0],origin[1]+u[1]);
 const angle=Math.atan2(advance[1]-base[1],advance[0]-base[0])*180/Math.PI;
 const outside=box[0]+box[2]<=0||box[1]+box[3]<=0||box[0]>=display.width||box[1]>=display.height;
 const eligible=!outside&&Math.abs(angle)<1&&item.dir!=='ttb'&&!style?.vertical;
 return {x:base[0],y:base[1],w:Math.hypot(last[0]-base[0],last[1]-base[1]),h:(item.height||fontHeight)*reading.userUnit,readingBox,displayBox:box,displayQuad:quad,angle,eligible,geometryReason:outside?'Outside the visible crop':!eligible?'Text orientation requires manual review':'',clipped:box[0]<0||box[1]<0||box[0]+box[2]>display.width||box[1]+box[3]>display.height};
}
export function unionBoxes(boxes){if(!boxes.length)return null;return bounds(boxes.flatMap(b=>[[b[0],b[1]],[b[0]+b[2],b[1]+b[3]]]));}
export function extractionRecord(pages){return {version:1,pages:pages.map(p=>({page:p.page,viewBox:p.viewBox,userUnit:p.userUnit,rotation:p.rotation,readingRotation:p.readingRotation,width:p.width,height:p.height,displayWidth:p.displayWidth,displayHeight:p.displayHeight,viewportTransform:p.viewportTransform,readingTransform:p.readingTransform,fonts:p.fonts,rawItems:p.rawItems,items:p.items,...(p.graphics?{graphics:p.graphics,structure:p.structure,tables:p.tables,layout:p.layout,evidenceWarnings:p.evidenceWarnings}: {})}))};}
