import {actualTextItems} from './pdf-text.mjs';
import {readingRotation,textGeometry} from './pdf-geometry.mjs';
// The injected normalizer is PDF.js's own Unicode normalizer. Keep its raw
// decoded string separately; neither this layer nor the parser guesses glyphs.
export function extractPageData(page,content,normalize=s=>s){
 const rawItems=[];let n=0;
 const marked=content.items.map(i=>{if(typeof i.str!=='string')return {...i};const id=`p${page.pageNumber}-t${n++}`,raw={id,text:i.str,transform:[...i.transform],width:i.width,height:i.height,font:i.fontName||'',direction:i.dir||'ltr',hasEOL:!!i.hasEOL};rawItems.push(raw);return {...i,str:normalize(i.str),sourceIds:[id]};});
 const fonts=Object.fromEntries(Object.entries(content.styles||{}).map(([id,s])=>[id,{family:s.fontFamily||'',ascent:s.ascent??null,descent:s.descent??null,vertical:!!s.vertical}]));
 const normalized=actualTextItems(marked),rotation=readingRotation(normalized,page.rotate),display=page.getViewport({scale:1}),reading=page.getViewport({scale:1,rotation});
 const items=normalized.map(i=>{const geometry=textGeometry(i,content.styles?.[i.fontName],reading,display);return {text:i.str,sourceIds:i.sourceIds||[],replacement:!!i.replacement,direction:i.dir||'ltr',hasEOL:!!i.hasEOL,font:i.fontName||'',...(geometry||{x:0,y:0,w:0,h:0,eligible:false,geometryReason:'Invalid text transform'})};});
 return {page:page.pageNumber,width:reading.width,height:reading.height,viewBox:[...page.view],userUnit:page.userUnit,rotation:page.rotate,readingRotation:rotation,displayWidth:display.width,displayHeight:display.height,viewportTransform:[...display.transform],readingTransform:[...reading.transform],fonts,rawItems,items};
}
