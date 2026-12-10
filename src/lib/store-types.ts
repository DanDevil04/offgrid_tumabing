export type StoreCategory = {
  id: string | number
  name: string
  slug: string
  sortOrder?: number | null
  active?: boolean | null
}

export type StoreProduct = {
  id: string
  name: string
  slug: string
  sku: string
  category:
    | {
        id: string
        name: string
        slug: string
        active?: boolean | null
      }
    | string
  description: string
  price: number
  compareAtPrice?: number | null
  availability: string
  featured: boolean
  newArrival: boolean
  popularity: number
  image:
    | { url?: string | null; alt?: string | null; width?: number | null; height?: number | null }
    | string
  productOnlyImage?: StoreProduct['image'] | null
  modelImage?: StoreProduct['image'] | null
  gallery?: Array<{ image: StoreProduct['image'] }> | null
  variants: Array<{
    size: string
    color: string
    colorHex: string
    onlineStock: number
    storeStock: number
  }>
}

export function imageUrl(image: StoreProduct['image']) {
  return typeof image === 'object' ? (image.url ?? '') : ''
}

export function imageAlt(image: StoreProduct['image'], fallback: string) {
  return typeof image === 'object' ? (image.alt ?? fallback) : fallback
}

export function primaryProductImage(product: StoreProduct) {
  return product.productOnlyImage ?? product.image
}

export function onModelProductImage(product: StoreProduct) {
  return product.modelImage ?? primaryProductImage(product)
}

export function categorySlug(category: StoreProduct['category']) {
  return typeof category === 'object' ? category.slug : category
}

export function categoryName(category: StoreProduct['category']) {
  return typeof category === 'object'
    ? category.name
    : category.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}
