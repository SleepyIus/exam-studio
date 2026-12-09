import {unionBoxes} from './pdf-geometry.mjs';
import {bounds,contains} from './pdf-evidence.mjs';

// Sparse horizontal bar plots use filled rectangles rather than many strokes.
// Require a shared grid, aligned bars, category labels, and numeric axis labels.
function barPlotLabels(page,blocks,edges,box){
 if(edges.length<3||edges.some(e=>Math.abs(e.a[0]-e.b[0])>1||Math.abs(Math.min(e.a[1],e.b[1])-box[1])>1||Math.abs(Math.max(e.a[1],e.b[1])-box[1]-box[3])>1))return null;
 const bars=(page.graphics.marks||[]).filter(m=>m.displayBox&&contains(box,m.box,1)&&m.box[2]>m.box[3]*1.5&&m.box[3]>=4&&Math.abs(m.box[0]-box[0])<=1);
 if(bars.length<2||bars.some((bar,i)=>bars.slice(i+1).some(other=>Math.abs(bar.box[1]-other.box[1])<Math.max(bar.box[3],other.box[3]))))return null;
 const labels=blocks.filter(b=>b.displayBox&&b.y>=box[1]-40&&b.y<=box[1]+box[3]+40);
 if(bars.some(bar=>!labels.some(b=>/[a-z]/i.test(b.text)&&b.end<=box[0]&&b.y>=bar.box[1]&&b.y<=bar.box[1]+bar.box[3])))return null;
 if(labels.filter(b=>/^\d+(?:\.\d+)?$/.test(b.text)&&b.y>box[1]+box[3]&&b.x>=box[0]-12&&b.end<=box[0]+box[2]+12).length<3)return null;
 return labels;
}

// Preserve an inline vector plot between a question stem and its first choice.
// Geometry supplies only the crop, never an interpretation or an answer. Leave
// tables, incomplete drawing evidence, cross-page material and uncertain text
// boundaries to the existing source-review tools.
export function inlineVectorExhibit(page,blocks){
 if(!page?.graphics||page.graphics.warnings?.length||blocks.length<2||blocks.some(b=>b.page!==page.page||b.tableId))return null;
 const firstChoice=blocks.findIndex(b=>/^A[.):]\s+/.test(b.text));
 if(firstChoice<1)return null;
 const start=blocks[0],end=blocks[firstChoice];
 const edges=page.graphics.lines.filter(e=>e.reliable&&e.displayA&&e.displayB&&Math.abs(e.a[1]-e.b[1])>2&&Math.min(e.a[1],e.b[1])>start.y+2&&Math.max(e.a[1],e.b[1])<end.y-end.h-3&&Math.min(e.a[0],e.b[0])>=start.x-3);
 if(!edges.length)return null;
 const box=unionBoxes(edges.map(e=>bounds([e.a,e.b])));
 if(box[2]<80||box[3]<24||box[2]>page.width*.94)return null;
 const barLabels=edges.length<12?barPlotLabels(page,blocks.slice(1,firstChoice),edges,box):null;
 if(edges.length<12&&!barLabels)return null;
 const labels=barLabels||blocks.slice(1,firstChoice).filter(b=>b.x>=box[0]-12&&b.end<=box[0]+box[2]+12&&b.y>=box[1]&&b.y<=box[1]+box[3]+18);
 // Axis labels may be omitted from the rebuilt stem only when their visible
 // text remains in the crop. Other captions stay in the prompt as well.
 const axes=barLabels||labels.filter(b=>/^\d+(?:\.\d+)?\s*(?:s|sec|ms)?$/.test(b.text));
 const display=unionBoxes([...edges.map(e=>bounds([e.displayA,e.displayB])),...labels.map(b=>b.displayBox).filter(Boolean)]);
 if(!display||labels.some(b=>!b.displayBox))return null;
 return sourceCrop(page,blocks,firstChoice,display,axes);
}

function sourceCrop(page,blocks,firstChoice,display,retainedText){
 const padded=[display[0]-3,display[1]-3,display[2]+6,display[3]+6];
 if(!contains([0,0,page.displayWidth,page.displayHeight],padded,0))return null;
 // A transformed crop must never include another question, an answer choice,
 // or a key. Validate in display coordinates as well as reading coordinates.
 const overlaps=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
 if(blocks.slice(firstChoice).some(b=>b.displayBox&&overlaps(padded,b.displayBox)))return null;
 const sourceIds=new Set(blocks.flatMap(b=>b.sourceIds||[]));
 if(page.items?.some(item=>item.text.trim()&&item.displayBox&&overlaps(padded,item.displayBox)&&!item.sourceIds?.some(id=>sourceIds.has(id))))return null;
 return {ref:{page:page.page,title:'Source figure',rect:padded.map((v,i)=>v/(i%2?page.displayHeight:page.displayWidth))},axisIds:new Set(retainedText.map(b=>b.id))};
}

// Ruled reference tables under an explicit reading preamble stay as source
// excerpts. Their layout is preserved; no matrix interaction or key is inferred.
export function inlineTableExhibit(page,blocks){
 if(!page?.graphics||page.graphics.warnings?.length||blocks.some(b=>b.page!==page.page||b.tableId)||!/^\d+[.):]?\s+Read (?:the )?(?:information|table) below\.$/i.test(blocks[0]?.text||''))return null;
 const firstChoice=blocks.findIndex(b=>/^A[.):]\s+/.test(b.text));
 if(firstChoice<1)return null;
 const start=blocks[0],end=blocks[firstChoice];
 const bands=(page.graphics.marks||[]).filter(m=>m.displayBox&&m.box[0]>=start.x-3&&m.box[1]>start.y+2&&m.box[1]+m.box[3]<end.y-end.h-3&&m.box[2]>100&&m.box[3]>=10&&m.box[3]<50);
 const candidates=[];
 for(const band of bands){
  const rules=page.graphics.lines.filter(e=>e.reliable&&e.displayA&&e.displayB&&Math.abs(e.a[1]-e.b[1])<1&&Math.abs(Math.min(e.a[0],e.b[0])-band.box[0])<1&&Math.abs(Math.abs(e.a[0]-e.b[0])-band.box[2])<1&&e.a[1]>=band.box[1]+band.box[3]-1&&e.a[1]<end.y-end.h-3).sort((a,b)=>a.a[1]-b.a[1]);
  if(rules.length<3||Math.abs(rules[0].a[1]-band.box[1]-band.box[3])>1)continue;
  const lastY=rules.at(-1).a[1];
  const labels=blocks.slice(1,firstChoice).filter(b=>b.y>=band.box[1]&&b.y<=lastY&&b.x>=band.box[0]&&b.end<=band.box[0]+band.box[2]);
  // Require two header cells, body text in every row, and a stem after the table.
  if(labels.filter(b=>b.y<rules[0].a[1]).length<2||rules.some((rule,i)=>i>0&&!labels.some(b=>b.y>rules[i-1].a[1]&&b.y<rule.a[1]))||!blocks.slice(1,firstChoice).some(b=>b.y>lastY&&/[?]$/.test(b.text)))continue;
  if(labels.some(b=>!b.displayBox))continue;
  const display=unionBoxes([band.displayBox,...rules.map(e=>bounds([e.displayA,e.displayB])),...labels.map(b=>b.displayBox)]);
  const crop=sourceCrop(page,blocks,firstChoice,display,labels);
  if(crop){crop.ref.title='Source table';candidates.push(crop);}
 }
 return candidates.length===1?candidates[0]:null;
}
