'use client'
import { useState } from 'react'
import { parseManifest, type ImportItem } from '@/lib/bulk-import'
import { readImportZip } from './zip'
export default function BulkImport() {
  const [items,setItems]=useState<ImportItem[]>([])
  const [assets,setAssets]=useState<Map<string,Uint8Array>>(new Map())
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [results,setResults]=useState<Record<string,string>>({})
  async function load(file:File) {
    setBusy(true);setError('');setItems([]);setResults({});setAssets(new Map())
    try {
      const entries=await readImportZip(file)
      const manifest=parseManifest(JSON.parse(new TextDecoder().decode(entries.get('products.json')!)))
      for(const item of manifest) for(const name of [item.productImage,item.modelImage]) if(!entries.has(name)) throw new Error('Missing image: '+name)
      setAssets(entries);setItems(manifest)
    }catch(e){setError(e instanceof Error?e.message:'Invalid ZIP')}
    finally{setBusy(false)}
  }
  async function submit() {
    if(busy || !items.length || Object.keys(results).length)return
    setBusy(true);setError('')
    try {
      for(const item of items){
        const form=new FormData()
        form.set('product',JSON.stringify(item))
        for(const key of ['productImage','modelImage'] as const){
          const source=assets.get(item[key])!
          const copy=new Uint8Array(source.length);copy.set(source)
          form.set(key,new Blob([copy.buffer]),item[key].split('/').pop()!)
        }
        try{
          const response=await fetch('/api/admin-bulk-import',{method:'POST',body:form,credentials:'same-origin'})
          const data=await response.json()
          setResults(old=>({...old,[item.sku]:(response.ok?'Imported: ': 'Not imported: ')+String(data.message??response.status)}))
          if(response.status===403||response.status===503||response.status>=500){setError('Import stopped. Review results and media before retrying.');break}
        }catch{setResults(old=>({...old,[item.sku]:'Unknown result: check catalog before retrying'}));setError('Connection interrupted; import stopped.');break}
      }
    }finally{setBusy(false)}
  }
  function template(){
    const data=[{name:'Example product',sku:'OG-EXAMPLE-01',slug:'example-product',category:'outerwear',description:'Replace with verified description.',price:1990,color:'Black',colorHex:'#171717',sizes:['S','M','L','XL','XXL'],productImage:'images/example-studio.jpg',modelImage:'images/example-model.jpg'}]
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    const a=document.createElement('a');a.href=url;a.download='products.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <section className="mt-5 bg-white p-5 space-y-4">
    <h2 className="text-lg font-bold">Bulk product import</h2>
    <p className="text-sm">Select one ZIP containing products.json and separate studio/model images in an images/ folder. Up to 25 products, 1.5 MB per image. Imported items are archived with zero stock; existing products are never overwritten.</p>
    <button className="underline text-sm font-bold" type="button" onClick={template}>Get manifest template</button>
    <input className="block w-full text-sm" type="file" accept=".zip,application/zip" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void load(file)}}/>
    {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}
    {items.length>0&&<><p className="text-sm font-bold">{items.length} products validated locally</p><div className="overflow-auto"><table className="w-full text-xs text-left"><thead><tr><th>Name</th><th>SKU</th><th>Category</th><th>Price</th><th>Result</th></tr></thead><tbody>{items.map(item=><tr key={item.sku} className="border-t border-black/10"><td className="py-2">{item.name}</td><td>{item.sku}</td><td>{item.category}</td><td>₱{item.price.toLocaleString('en-PH')}</td><td>{results[item.sku]??'Pending'}</td></tr>)}</tbody></table></div>
    <button type="button" className="bg-black text-white px-4 py-3 text-sm font-bold disabled:opacity-50" disabled={busy||Object.keys(results).length>0} onClick={()=>void submit()}>{busy?'Processing…':'Import as archived'}</button></>}
  </section>
}
