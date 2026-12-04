import {contains,itemBox,bounds} from './pdf-evidence.mjs';
import {point} from './pdf-geometry.mjs';
const near=(a,b)=>Math.abs(a-b)<1.5;
const unique=values=>values.sort((a,b)=>a-b).reduce((a,x)=>{if(!a.length||!near(a.at(-1),x))a.push(x);return a;},[]);
const covers=(segments,at,start,end)=>{let reached=start;for(const s of segments.filter(s=>near(s.at,at)).sort((a,b)=>a.lo-b.lo)){if(s.lo>reached+1.5)break;if(s.hi>=reached-1.5)reached=Math.max(reached,s.hi);}return reached>=end-1.5;};
const inverse=m=>{const d=m[0]*m[3]-m[1]*m[2];return [m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d];};
export function tableGeometry(page){
 const edges=(page.graphics?.lines||[]).filter(l=>l.reliable).map(l=>{const [x,y]=l.a,[u,v]=l.b;return Math.abs(y-v)<1?{axis:'h',at:(y+v)/2,lo:Math.min(x,u),hi:Math.max(x,u)}:Math.abs(x-u)<1?{axis:'v',at:(x+u)/2,lo:Math.min(y,v),hi:Math.max(y,v)}:null;}).filter(Boolean);
 // Bound quadratic connectivity work. Dense illustrations remain source exhibits.
 if(edges.length>1200)return [];
 const parent=edges.map((_,i)=>i),root=i=>parent[i]===i?i:(parent[i]=root(parent[i]));
 for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){const a=edges[i],b=edges[j],touch=a.axis===b.axis?near(a.at,b.at)&&a.lo<=b.hi+1.5&&b.lo<=a.hi+1.5:a.at>=b.lo-1.5&&a.at<=b.hi+1.5&&b.at>=a.lo-1.5&&b.at<=a.hi+1.5;if(touch)parent[root(j)]=root(i);}
 const groups=new Map();edges.forEach((e,i)=>{const r=root(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(e);});
 const tables=[],toPdf=inverse(page.readingTransform),display=p=>point(page.viewportTransform,...point(toPdf,...p));
 for(const group of groups.values()){
  const horizontal=group.filter(e=>e.axis==='h'),vertical=group.filter(e=>e.axis==='v'),xs=unique(vertical.map(e=>e.at)),ys=unique(horizontal.map(e=>e.at));
  if(xs.length<3||ys.length<3||xs.length>12||ys.length>32||xs.at(-1)-xs[0]<60||ys.at(-1)-ys[0]<25)continue;
  const cells=[];let complete=true;
  for(let r=0;r<ys.length-1;r++)for(let c=0;c<xs.length-1;c++){
   const x=xs[c],y=ys[r],right=xs[c+1],bottom=ys[r+1],box=[x,y,right-x,bottom-y];
   const closed=covers(horizontal,y,x,right)&&covers(horizontal,bottom,x,right)&&covers(vertical,x,y,bottom)&&covers(vertical,right,y,bottom);
   const items=page.items.filter(i=>i.eligible&&i.text.trim()&&contains(box,itemBox(i),1));
   const lines=[];for(const i of items.sort((a,b)=>a.y-b.y||a.x-b.x)){let line=lines.find(l=>Math.abs(l.y-i.y)<2);if(!line){line={y:i.y,items:[]};lines.push(line);}line.items.push(i);}
   const marked=(page.graphics.lines||[]).some(l=>{const mid=[(l.a[0]+l.b[0])/2,(l.a[1]+l.b[1])/2];return mid[0]>x+2&&mid[0]<right-2&&mid[1]>y+2&&mid[1]<bottom-2;})||[...(page.graphics.marks||[]).filter(m=>!m.emptyControl),...(page.graphics.images||[])].some(m=>contains(box,m.box,-1))||(page.structure?.forms||[]).some(f=>f.value&&!/^(Off|false)$/i.test(f.value)&&contains(box,f.box));
   const text=lines.map(l=>l.items.sort((a,b)=>a.x-b.x).map((i,n,a)=>(n&&i.x-a[n-1].x-a[n-1].w>1.2?' ':'')+i.text).join('')).join(' ').replace(/\s+/g,' ').trim();
   cells.push({row:r,column:c,box,displayBox:bounds([[x,y],[right,y],[right,bottom],[x,bottom]].map(display)),closed,marked,text,sourceIds:items.flatMap(i=>i.sourceIds)});complete&&=closed;
  }
  const box=[xs[0],ys[0],xs.at(-1)-xs[0],ys.at(-1)-ys[0]],inside=page.items.filter(i=>i.text.trim()&&i.eligible&&contains(box,itemBox(i),1));
  const assigned=cells.flatMap(c=>c.sourceIds),ambiguous=inside.some(i=>i.sourceIds.some(id=>assigned.filter(x=>x===id).length!==1));
  const table={id:`p${page.page}-table${tables.length}`,box,displayBox:bounds([[xs[0],ys[0]],[xs.at(-1),ys[0]],[xs.at(-1),ys.at(-1)],[xs[0],ys.at(-1)]].map(display)),rows:ys.length-1,columns:xs.length-1,cells,reliable:complete&&!ambiguous,reason:!complete?'Missing boundaries or merged cells':ambiguous?'Text crosses cell boundaries':''};
  for(const i of inside)i.tableId=table.id;
  tables.push(table);if(tables.length>=50)break;
 }
 return tables;
}
