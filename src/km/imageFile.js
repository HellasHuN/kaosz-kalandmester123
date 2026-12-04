import { validImage } from "./desk.js";

export async function thumbnail(file,{edge=640,max=270000}={}){
  if (!file || !/^image\/(?:png|jpe?g|webp)$/.test(file.type) || file.size>10*1024*1024)
    throw Error("PNG, JPG vagy WebP kép tölthető be, legfeljebb 10 MB.");
  let bitmap;
  try {
    bitmap=await createImageBitmap(file);
    if(bitmap.width*bitmap.height>48e6)throw Error("A kép felbontása túl nagy.");
    const canvas=document.createElement("canvas");
    const scale=Math.min(1,edge/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext("2d");context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const quality of [.84,.72,.6,.48,.36]){
      const data=canvas.toDataURL("image/webp",quality);
      if(validImage(data,max))return data;
    }
  } finally { bitmap?.close(); }
  throw Error("A képet nem sikerült a menthető méretre csökkenteni.");
}
