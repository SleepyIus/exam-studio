import {unionBoxes} from './pdf-geometry.mjs';
import {bounds,contains} from './pdf-evidence.mjs';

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
 if(edges.length<12)return null;
 const box=unionBoxes(edges.map(e=>bounds([e.a,e.b])));
 if(box[2]<80||box[3]<24||box[2]>page.width*.94)return null;
 const labels=blocks.slice(1,firstChoice).filter(b=>b.x>=box[0]-12&&b.end<=box[0]+box[2]+12&&b.y>=box[1]&&b.y<=box[1]+box[3]+18);
 // Axis labels may be omitted from the rebuilt stem only when their visible
 // text remains in the crop. Other captions stay in the prompt as well.
 const axes=labels.filter(b=>/^\d+(?:\.\d+)?\s*(?:s|sec|ms)?$/.test(b.text));
 const display=unionBoxes([...edges.map(e=>bounds([e.displayA,e.displayB])),...labels.map(b=>b.displayBox).filter(Boolean)]);
 if(!display||labels.some(b=>!b.displayBox))return null;
 const padded=[display[0]-3,display[1]-3,display[2]+6,display[3]+6];
 if(!contains([0,0,page.displayWidth,page.displayHeight],padded,0))return null;
 // A transformed crop must never include another question, an answer choice,
 // or a key. Validate in display coordinates as well as reading coordinates.
 const overlaps=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
 if(blocks.slice(firstChoice).some(b=>b.displayBox&&overlaps(padded,b.displayBox)))return null;
 const sourceIds=new Set(blocks.flatMap(b=>b.sourceIds||[]));
 if(page.items?.some(item=>item.text.trim()&&item.displayBox&&overlaps(padded,item.displayBox)&&!item.sourceIds?.some(id=>sourceIds.has(id))))return null;
 return {ref:{page:page.page,title:'Source figure',rect:padded.map((v,i)=>v/(i%2?page.displayHeight:page.displayWidth))},axisIds:new Set(axes.map(b=>b.id))};
}
