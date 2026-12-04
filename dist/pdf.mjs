import * as pdfjs from './vendor/pdf.mjs';
import {actualTextItems} from './pdf-text.mjs';
pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.mjs',import.meta.url).href;
export async function openPDF(bytes) {
  return pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,cMapUrl:new URL('./vendor/cmaps/',import.meta.url).href,cMapPacked:true,standardFontDataUrl:new URL('./vendor/standard_fonts/',import.meta.url).href,wasmUrl:new URL('./vendor/wasm/',import.meta.url).href}).promise;
}
export async function extractPDF(bytes,onProgress=()=>{}) {
  const doc=await openPDF(bytes),pages=[];
  try{
    if(doc.numPages>250)throw Error('Please split this PDF into files of 250 pages or fewer.');
    for(let n=1;n<=doc.numPages;n++) {
      const page=await doc.getPage(n),viewport=page.getViewport({scale:1}),content=await page.getTextContent({includeMarkedContent:true});
      pages.push({width:viewport.width,height:viewport.height,items:actualTextItems(content.items).map(i=>({text:i.str,x:i.transform[4],y:viewport.height-i.transform[5],w:i.width,h:i.height||12,font:i.fontName||''}))});
      onProgress(n,doc.numPages);
    }
    return pages;
  }finally{await doc.destroy();}
}
