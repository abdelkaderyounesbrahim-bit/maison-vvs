"use client";
import Image from "next/image";
import { useState } from "react";
export function ProductGallery({name,images}:{name:string;images:string[]}){
 const [active,setActive]=useState(0);const current=images[active];
 return <div><div className="relative aspect-[4/5] overflow-hidden bg-[#eeeae2]">{current?<Image src={current} alt={name} fill priority sizes="(max-width:768px) 100vw,50vw" className="object-cover"/>:<div className="flex h-full items-center justify-center text-neutral-400">صورة المنتج</div>}</div>{images.length>1&&<div className="mt-3 grid grid-cols-5 gap-2">{images.map((src,index)=><button key={`${src}-${index}`} onClick={()=>setActive(index)} aria-label={`عرض الصورة ${index+1}`} aria-pressed={active===index} className={`relative aspect-square overflow-hidden border ${active===index?"border-[#a98950]":"border-transparent"}`}><Image src={src} alt={`${name} - ${index+1}`} fill sizes="80px" className="object-cover"/></button>)}</div>}</div>;
}
