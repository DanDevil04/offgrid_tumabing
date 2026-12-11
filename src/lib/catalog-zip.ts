// Browser-only ZIP reader: bounded, no filesystem extraction, no dependencies.
export async function readCatalogZip(file:File) {
  if(file.size>60*1024*1024||file.size<22) throw Error('ZIP must be under 60 MB')
  const b=await file.arrayBuffer(), v=new DataView(b)
  const u16=(p:number)=>v.getUint16(p,true), u32=(p:number)=>v.getUint32(p,true)
  let e=b.byteLength-22
  while(e>=Math.max(0,b.byteLength-65557)&&u32(e)!==0x06054b50) e--
  if(e<Math.max(0,b.byteLength-65557)||e+22+u16(e+20)!==b.byteLength||u16(e+4)||u16(e+6)||u16(e+8)!==u16(e+10)) throw Error('Invalid or multi-volume ZIP')
  const count=u16(e+10), end=u32(e+16)+u32(e+12)
  let p=u32(e+16)
  if(count>51||end!==e||p>e) throw Error('Unsupported ZIP directory')
  const files=new Map<string,Blob>()
  let total=0
  for(let i=0;i<count;i++){
    if(p+46>end||u32(p)!==0x02014b50) throw Error('Invalid ZIP entry')
    const flags=u16(p+8), method=u16(p+10), compressed=u32(p+20), size=u32(p+24), n=u16(p+28), extra=u16(p+30), comment=u16(p+32), local=u32(p+42)
    if(p+46+n+extra+comment>end) throw Error('Invalid ZIP entry length')
    const name=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(b,p+46,n))
    p+=46+n+extra+comment
    if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,110}$/.test(name)||files.has(name)||flags&1||![0,8].includes(method)||size>1800000||local+30>u32(e+16)||u32(local)!==0x04034b50) throw Error('ZIP contains unsupported files; use flat filenames, maximum 1.8 MB each')
    total+=size
    if(total>60*1024*1024) throw Error('ZIP expansion limit exceeded')
    const start=local+30+u16(local+26)+u16(local+28)
    if(start+compressed>u32(e+16)) throw Error('Invalid ZIP data')
    const raw=new Blob([b.slice(start,start+compressed)])
    let out=raw
    if(method===8){
      const reader=raw.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
      const chunks:Uint8Array<ArrayBuffer>[]=[]
      let len=0
      try {while(true){const {done,value}=await reader.read();if(done)break;len+=value.byteLength;if(len>size)throw Error('ZIP expansion exceeded');chunks.push(new Uint8Array(value))}}
      finally {await reader.cancel()}
      out=new Blob(chunks)
    }
    if(out.size!==size)throw Error('ZIP size mismatch')
    files.set(name,out)
  }
  if(p!==end)throw Error('Invalid ZIP directory size')
  return files
}
