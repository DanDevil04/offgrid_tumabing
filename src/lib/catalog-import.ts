export const sizes = ['S', 'M', 'L', 'XL', 'XXL', 'ONE SIZE'] as const
export type ImportItem = {name:string; sku:string; slug:string; categorySlug:string; description:string; price:number; color:string; colorHex:string; sizes:(typeof sizes)[number][]; studio:string; model:string}
const filename = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,100}\.(jpg|jpeg|png|webp)$/i
export function parseItem(input:unknown): ImportItem {
  if (!input || typeof input !== 'object') throw Error('Invalid product')
  const p = input as Record<string, unknown>
  function str(k:string,max:number) {
    const v=p[k]
    if(typeof v!=='string'||!v.trim()||v.length>max) throw Error('Invalid '+k)
    return v.trim()
  }
  const name=str('name',120), sku=str('sku',64), slug=str('slug',100), categorySlug=str('categorySlug',80)
  const description=str('description',2000), color=str('color',60), colorHex=str('colorHex',7), studio=str('studio',110), model=str('model',110)
  if(!/^[A-Z0-9_-]+$/.test(sku)||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(categorySlug)||!/^#[0-9a-f]{6}$/i.test(colorHex)||!filename.test(studio)||!filename.test(model)||studio.toLowerCase()===model.toLowerCase()) throw Error('Invalid SKU, slug, color or image filenames')
  if(typeof p.price!=='number'||!Number.isFinite(p.price)||p.price<=0||p.price>1000000) throw Error('Invalid price')
  if(!Array.isArray(p.sizes)||!p.sizes.length||p.sizes.length>6||p.sizes.some(s=>!sizes.includes(s))||new Set(p.sizes).size!==p.sizes.length) throw Error('Invalid sizes')
  return {name,sku,slug,categorySlug,description,price:p.price,color,colorHex,sizes:p.sizes,studio,model}
}
export function parseManifest(input:unknown): ImportItem[] {
  if(!Array.isArray(input)||!input.length||input.length>25) throw Error('Manifest must contain 1–25 products')
  const items=input.map(parseItem)
  for(const field of ['sku','slug'] as const) if(new Set(items.map(p=>p[field])).size!==items.length) throw Error('Duplicate '+field+' in manifest')
  const files=items.flatMap(p=>[p.studio.toLowerCase(),p.model.toLowerCase()])
  if(new Set(files).size!==files.length) throw Error('Each product needs its own two photos')
  return items
}
