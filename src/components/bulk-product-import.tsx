'use client'
import {useState} from 'react'
import {parseManifest,type ImportItem} from '@/lib/catalog-import'
import {readCatalogZip} from '@/lib/catalog-zip'
export function BulkProductImport(){
  const [items,setItems]=useState<ImportItem[]>([])
  const [files,setFiles]=useState<Map<string,Blob>>(new Map())
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [results,setResults]=useState<string[]>([])
  async function load(file:File){
    setBusy(true);setItems([]);setResults([]);setMessage('')
    try{
      const archive=await readCatalogZip(file), manifest=archive.get('products.json')
      if(!manifest||manifest.size>128000)throw Error('Missing or oversized products.json')
      const list=parseManifest(JSON.parse(await manifest.text()))
      for(const item of list)for(const name of [item.studio,item.model])if(!archive.get(name)?.size)throw Error('Missing image: '+name)
      setFiles(archive);setItems(list);setMessage('Validated '+list.length+' products. Review before importing.')
    }catch(e){setMessage(e instanceof Error?e.message:'Cannot read ZIP')}
    finally{setBusy(false)}
  }
  async function run(){
    if(busy||!items.length)return
    setBusy(true);setResults([]);setMessage('Importing sequentially…')
    let imported=0,skipped=0,failed=0
    try{
      for(const item of items){
        try{
          const form=new FormData()
          form.append('product',JSON.stringify(item))
          form.append('studio',files.get(item.studio)!,item.studio)
          form.append('model',files.get(item.model)!,item.model)
          const res=await fetch('/api/catalog-bulk-import',{method:'POST',body:form})
          const data=await res.json()
          if(!res.ok)throw Error(data.error||'Request failed')
          if(data.status==='skipped'){skipped++;setResults(r=>[...r,item.sku+': skipped (already exists)'])}
          else if(data.status==='imported'){imported++;setResults(r=>[...r,item.sku+': imported as archived'])}
          else throw Error('Unexpected response')
        }catch(e){failed++;setResults(r=>[...r,item.sku+': '+(e instanceof Error?e.message:'Failed')]);break}
      }
      setMessage(imported+' imported, '+skipped+' skipped, '+failed+' failed. '+(failed?'Stopped after first error; retry skips existing products.':'Refresh the page to see imported records.'))
    }finally{setBusy(false)}
  }
  return <section className="mt-5 bg-white p-5">
    <h2 className="text-sm font-bold uppercase tracking-widest">Bulk import products</h2>
    <p className="mt-2 text-xs text-black/70">Choose one ZIP with products.json and two separate image files per product. Up to 25 products; each image max 1.8 MB. All imports are archived with zero stock until reviewed.</p>
    <input className="mt-4 block text-xs" type="file" accept=".zip,application/zip" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void load(f)}}/>
    {message&&<p role="status" className="mt-3 text-xs">{message}</p>}
    {items.length>0&&<><div className="mt-3 max-h-64 overflow-auto text-xs">{items.map(item=><div className="border-b border-black/10 py-2" key={item.sku}>{item.sku} — {item.name} — ₱{item.price.toLocaleString('en-PH')}</div>)}</div>
    <button type="button" disabled={busy} onClick={()=>void run()} className="mt-4 bg-black px-4 py-3 text-xs font-bold uppercase text-white disabled:opacity-50">Import {items.length} products</button></>}
    {results.length>0&&<ul className="mt-3 space-y-1 text-xs">{results.map((r,i)=><li key={i}>{r}</li>)}</ul>}
  </section>
}
