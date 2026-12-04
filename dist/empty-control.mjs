// Recognize only the standard four-cubic, unfilled circle path. Arbitrary
// curves, filled dots, ticks and clipped/dashed paths remain possible marks.
export function circlePath(data) {
  if(!data || data[0]!==0)return false;
  let start=[data[1],data[2]],at=3;const segments=[];
  while(at<data.length&&data[at]===2){segments.push(Array.from(data.slice(at+1,at+7)));at+=7;}
  if(segments.length!==4 || !(at===data.length || at+1===data.length&&data[at]===4))return false;
  const points=[start,...segments.map(s=>s.slice(4))];
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const rx=(Math.max(...xs)-Math.min(...xs))/2,ry=(Math.max(...ys)-Math.min(...ys))/2;
  if(!(rx>0&&ry>0)||Math.abs(rx-ry)>.02*Math.max(rx,ry))return false;
  const center=[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...ys)+Math.min(...ys))/2];
  const unit=p=>[(p[0]-center[0])/rx,(p[1]-center[1])/ry],close=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.005);
  const first=unit(start),end=unit(segments[0].slice(4));
  if(![[1,0],[0,1],[-1,0],[0,-1]].some(p=>close(p,first)))return false;
  const direction=close(end,[-first[1],first[0]])?1:close(end,[first[1],-first[0]])?-1:0;
  if(!direction)return false;
  let p=first;const k=.55228475;
  for(const s of segments){const e=[-direction*p[1],direction*p[0]];
    if(!close(unit(s.slice(4)),e)||!close(unit(s.slice(0,2)),[p[0]+k*e[0],p[1]+k*e[1]])||!close(unit(s.slice(2,4)),[e[0]+k*p[0],e[1]+k*p[1]]))return false;p=e;
  }
  return close(p,first);
}
