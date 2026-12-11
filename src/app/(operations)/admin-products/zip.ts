import { MAX_IMAGE } from '@/lib/bulk-import'
const decoder = new TextDecoder('utf-8',{fatal:true})
const MAX_ARCHIVE = 80000000
export async function readImportZip(file:File) {
  if (file.size > MAX_ARCHIVE || file.size < 22) throw new Error('ZIP must be between 22 bytes and 80 MB')
  const raw = await file.arrayBuffer(), bytes = new Uint8Array(raw), dv = new DataView(raw)
  const u16 = (p:number)=>dv.getUint16(p,true), u32=(p:number)=>dv.getUint32(p,true)
  let end=-1
  for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--) {
    if(u32(p)===0x06054b50 && p+22+u16(p+20)===bytes.length){end=p;break}
  }
  if(end<0 || u16(end+4)!==0 || u16(end+6)!==0 || u16(end+8)!==u16(end+10)) throw new Error('Unsupported ZIP')
  const count=u16(end+10), cd=u32(end+16), cdSize=u32(end+12)
  if(count<1 || count>53 || cd+cdSize!==end) throw new Error('Invalid ZIP directory')
  const entries=new Map<string,Uint8Array>()
  let p=cd
  for(let i=0;i<count;i++){
    if(p+46>end || u32(p)!==0x02014b50) throw new Error('Invalid ZIP entry')
    const flags=u16(p+8),method=u16(p+10),packed=u32(p+20),size=u32(p+24),nl=u16(p+28),xl=u16(p+30),cl=u16(p+32),offset=u32(p+42)
    if(p+46+nl+xl+cl>end || flags&1 || ![0,8].includes(method)) throw new Error('Unsupported ZIP entry')
    const name=decoder.decode(bytes.subarray(p+46,p+46+nl))
    p+=46+nl+xl+cl
    if(name==='images/' && size===0) continue
    if(name!=='products.json' && !/^images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(name)) throw new Error('Unexpected ZIP path: '+name)
    const cap=name==='products.json'?100000:MAX_IMAGE
    if(!size || size>cap || entries.has(name) || offset+30>cd || u32(offset)!==0x04034b50 || u16(offset+8)!==method) throw new Error('Invalid or oversized ZIP file: '+name)
    const start=offset+30+u16(offset+26)+u16(offset+28)
    if(start+packed>cd) throw new Error('Invalid ZIP data')
    const data=bytes.slice(start,start+packed)
    let output:Uint8Array
    if(method===0) output=data
    else {
      const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw' as CompressionFormat))
      const reader=stream.getReader(), chunks:Uint8Array[]=[]
      let total=0
      try { while(true){ const {done,value}=await reader.read(); if(done)break;total+=value.length;if(total>cap || total>size){await reader.cancel();throw new Error('ZIP entry exceeds declared size')}chunks.push(value) } } finally {reader.releaseLock()}
      output=new Uint8Array(total);let pos=0;for(const chunk of chunks){output.set(chunk,pos);pos+=chunk.length}
    }
    if(output.length!==size) throw new Error('ZIP size mismatch')
    entries.set(name,output)
  }
  if(p!==end || !entries.has('products.json')) throw new Error('Missing products.json or invalid ZIP directory')
  return entries
}
