import {point,unionBoxes} from './pdf-geometry.mjs';
import {circlePath} from './empty-control.mjs';
export const multiply=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const identity=[1,0,0,1,0,0];
export const bounds=ps=>{const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)];};
export const rectPoints=b=>[[b[0],b[1]],[b[0]+b[2],b[1]],[b[0]+b[2],b[1]+b[3]],[b[0],b[1]+b[3]]];
export const contains=(a,b,t=1)=>b[0]>=a[0]-t&&b[1]>=a[1]-t&&b[0]+b[2]<=a[0]+a[2]+t&&b[1]+b[3]<=a[1]+a[3]+t;
export const itemBox=i=>i.readingBox||[i.x,i.y-i.h,i.w,i.h];

// PDF.js 5.4 constructPath uses compact DrawOPS arrays. Interpret only straight
// painted edges; clipped/transparent/dashed paths cannot establish closed cells.
export function drawingEvidence(list,OPS,page){
 const lines=[],boxes=[],images=[],marks=[],warnings=[];let state={m:identity,clipped:false,alpha:1,dashed:false},stack=[],annotation=0,curves=0;
 const mapped=points=>({box:bounds(points.map(p=>point(multiply(page.readingTransform,state.m),...p))),displayBox:bounds(points.map(p=>point(multiply(page.viewportTransform,state.m),...p)))});
 const edge=(a,b,reliable)=>{const rm=multiply(page.readingTransform,state.m),dm=multiply(page.viewportTransform,state.m),p=point(rm,...a),q=point(rm,...b);if([...p,...q].some(v=>!Number.isFinite(v)))return;if(Math.hypot(p[0]-q[0],p[1]-q[1])<2)return;lines.push({a:p,b:q,displayA:point(dm,...a),displayB:point(dm,...b),reliable:reliable&&!state.clipped&&!state.dashed&&state.alpha>0});};
 for(let n=0;n<Math.min(list.fnArray.length,300000)&&lines.length<12000;n++){
  const op=list.fnArray[n],a=list.argsArray[n]||[];
  if(op===OPS.beginAnnotation){annotation++;continue;}if(op===OPS.endAnnotation){annotation--;continue;}if(annotation)continue;
  if(op===OPS.save||op===OPS.paintFormXObjectBegin||op===OPS.beginGroup){stack.push({...state,m:[...state.m]});const m=op===OPS.paintFormXObjectBegin?a[0]:op===OPS.beginGroup?a[0]?.matrix:null;if(m)state.m=multiply(state.m,m);if(op===OPS.paintFormXObjectBegin&&a[1])state={...state,clipped:true};continue;}
  if(op===OPS.restore||op===OPS.paintFormXObjectEnd||op===OPS.endGroup){state=stack.pop()||{m:identity,clipped:false,alpha:1,dashed:false};continue;}
  if(op===OPS.transform){state.m=multiply(state.m,a);continue;}
  if(op===OPS.setDash){state.dashed=!!a[0]?.length;continue;}
  if(op===OPS.setGState){for(const [key,value] of a[0]||[])if(key==='CA'||key==='ca')state.alpha=Math.min(state.alpha,value);continue;}
  if(op===OPS.clip||op===OPS.eoClip){state.clipped=true;continue;}
  if([OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintImageMaskXObject,OPS.paintSolidColorImageMask].includes(op)){if(images.length<500)images.push({id:`p${page.page}-image${images.length}`,...mapped([[0,0],[1,0],[1,1],[0,1]])});continue;}
  if(op!==OPS.constructPath)continue;
  const paint=a[0],data=a[1]?.[0];if(!data||typeof data.length!=='number')continue;
  const stroked=[OPS.stroke,OPS.closeStroke,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].includes(paint);
  const filled=[OPS.fill,OPS.eoFill,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].includes(paint);
  let start,last,vertices=[],straight=true,curveBefore=curves;
  const close=()=>{if(!start||!last)return;if(stroked)edge(last,start,straight);if(straight&&vertices.length===4){const b=mapped(vertices),axis=vertices.every((v,i)=>{const q=vertices[(i+1)%4];return Math.abs(v[0]-q[0])<.1||Math.abs(v[1]-q[1])<.1;});if(axis){if(stroked&&boxes.length<1000)boxes.push({id:`p${page.page}-box${boxes.length}`,...b,reliable:!state.clipped&&!state.dashed&&state.alpha>0});if(filled&&!stroked&&Math.min(b.box[2],b.box[3])<=2.5){const raw=bounds(vertices),horizontal=raw[2]>raw[3];edge(horizontal?[raw[0],raw[1]+raw[3]/2]:[raw[0]+raw[2]/2,raw[1]],horizontal?[raw[0]+raw[2],raw[1]+raw[3]/2]:[raw[0]+raw[2]/2,raw[1]+raw[3]],true);}}}last=start;};
  for(let k=0;k<data.length;){const cmd=data[k++];if(cmd===0){start=last=[data[k++],data[k++]];vertices=[start];straight=true;}else if(cmd===1){const p=[data[k++],data[k++]];if(last&&stroked)edge(last,p,straight);last=p;vertices.push(p);}else if(cmd===4)close();else if(cmd===2||cmd===3){const length=cmd===2?6:4;last=[data[k+length-2],data[k+length-1]];k+=length;straight=false;curves++;}else break;}
  if((curves>curveBefore||filled)&&a[2]?.length===4&&marks.length<2000){const [x,y,u,v]=a[2],mark=mapped([[x,y],[u,y],[u,v],[x,v]]);if(mark.box[2]>3&&mark.box[3]>3){if(stroked&&!filled&&!state.clipped&&!state.dashed&&state.alpha>0&&circlePath(data)&&Math.max(mark.box[2],mark.box[3])<=18&&Math.abs(mark.box[2]-mark.box[3])<.3)mark.emptyControl=true;marks.push(mark);}}
 }
 if(list.fnArray.length>300000||lines.length>=12000)warnings.push('Drawing inspection reached its limit; some geometry remains only in the PDF.');
 return {lines,boxes,images,marks,curves,warnings};
}

// Optional structure is corroboration, never a source of clinical answers.
export function structureEvidence(tree,annotations,page){
 const nodes=[],warnings=[];const rawByMark=new Map();
 for(const raw of page.rawItems)for(const id of raw.markedIds||[]){if(!rawByMark.has(id))rawByMark.set(id,[]);rawByMark.get(id).push(raw.id);}
 const visit=(node,parent=null,depth=0)=>{if(!node||depth>30||nodes.length>=5000)return [];if(node.type==='content')return rawByMark.get(node.id)||[];if(node.type)return [];const id=`p${page.page}-tag${nodes.length}`,record={id,parent,role:String(node.role||''),alt:String(node.alt||'').slice(0,20000),sourceIds:[]};nodes.push(record);record.sourceIds=[...new Set((node.children||[]).flatMap(child=>visit(child,id,depth+1)))];const items=page.items.filter(i=>i.sourceIds.some(x=>record.sourceIds.includes(x)));if(items.length){record.box=unionBoxes(items.map(itemBox));record.displayBox=unionBoxes(items.map(i=>i.displayBox).filter(Boolean));}return record.sourceIds;};
 if(tree)visit(tree);
 const forms=annotations.filter(a=>a.subtype==='Widget'&&Array.isArray(a.rect)).slice(0,500).map((a,n)=>{const corners=[[a.rect[0],a.rect[1]],[a.rect[2],a.rect[1]],[a.rect[2],a.rect[3]],[a.rect[0],a.rect[3]]];return {id:`p${page.page}-field${n}`,name:String(a.fieldName||'').slice(0,1000),type:String(a.fieldType||''),value:(Array.isArray(a.fieldValue)?a.fieldValue.map(String):String(a.fieldValue??'')).toString().slice(0,20000),readOnly:!!a.readOnly,box:bounds(corners.map(p=>point(page.readingTransform,...p))),displayBox:bounds(corners.map(p=>point(page.viewportTransform,...p)))};});
 if(nodes.length>=5000)warnings.push('Tagged structure inspection reached its limit.');
 if(tree&&!nodes.some(n=>n.sourceIds.length))warnings.push('PDF tags could not be linked to extracted text; geometry remains the fallback.');
 return {nodes,forms,warnings};
}
