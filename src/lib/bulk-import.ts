export const sizes = ['S','M','L','XL','XXL','ONE SIZE'] as const
export type Size = typeof sizes[number]
export type ImportItem = {
  name: string; sku: string; slug: string; category: string; description: string;
  price: number; color: string; colorHex: string; sizes: Size[];
  productImage: string; modelImage: string;
}
export const MAX_IMAGE = 1500000
export function parseItem(value: unknown): ImportItem {
  if (!value || typeof value !== 'object') throw new Error('Invalid product')
  const v = value as Record<string, unknown>
  const str = (key: string, max: number) => {
    const x = v[key]
    if (typeof x !== 'string' || !x.trim() || x.length > max) throw new Error('Invalid '+key)
    return x.trim()
  }
  const name = str('name',120), sku = str('sku',60), slug = str('slug',120), category = str('category',80)
  if (!/^[A-Z0-9-]+$/.test(sku) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !/^[a-z0-9-]+$/.test(category)) throw new Error('Invalid SKU, slug or category')
  const description = str('description',2000), color = str('color',80), colorHex = str('colorHex',7)
  if (!/^#[0-9a-fA-F]{6}$/.test(colorHex)) throw new Error('Invalid color hex')
  const price = v.price
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || price > 1000000) throw new Error('Invalid price')
  if (!Array.isArray(v.sizes) || !v.sizes.length || v.sizes.length > sizes.length || !v.sizes.every(s => sizes.includes(s as Size)) || new Set(v.sizes).size !== v.sizes.length) throw new Error('Invalid sizes')
  const productImage = str('productImage',150), modelImage = str('modelImage',150)
  const valid = (s: string) => /^images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(s)
  if (!valid(productImage) || !valid(modelImage) || productImage === modelImage) throw new Error('Two different image paths required')
  return {name,sku,slug,category,description,price,color,colorHex,sizes:v.sizes as Size[],productImage,modelImage}
}
export function parseManifest(value: unknown): ImportItem[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 25) throw new Error('ZIP must contain 1 to 25 products')
  const items = value.map(parseItem)
  if (new Set(items.map(p=>p.sku)).size!==items.length || new Set(items.map(p=>p.slug)).size!==items.length || new Set(items.flatMap(p=>[p.productImage,p.modelImage])).size!==items.length*2) throw new Error('Duplicate SKU, slug or image path')
  return items
}
