import { unstable_cache } from 'next/cache'
import { getPayloadClient, findBySlug } from '@/lib/payload'
import type { StoreCategory, StoreProduct } from '@/lib/store-types'

export const getProducts = unstable_cache(
  async (): Promise<StoreProduct[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'products',
      overrideAccess: false,
      depth: 1,
      limit: 200,
      sort: '-createdAt',
      where: { availability: { not_equals: 'archived' } },
    })
    return result.docs as unknown as StoreProduct[]
  },
  ['offgrid-products-v6'],
  { tags: ['products'], revalidate: 60 },
)

export const getCategories = unstable_cache(
  async (): Promise<StoreCategory[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'categories',
      overrideAccess: false,
      depth: 0,
      limit: 100,
      sort: 'sortOrder',
      where: { active: { equals: true } },
    })
    return result.docs as unknown as StoreCategory[]
  },
  ['offgrid-categories-v1'],
  { tags: ['products'], revalidate: 60 },
)

export const getProductBySlug = (slug: string) =>
  unstable_cache(
    async () =>
      (await findBySlug('products', slug, { depth: 2 })) as unknown as StoreProduct | null,
    [`offgrid-product-v6-${slug}`],
    { tags: ['products', `product:${slug}`], revalidate: 60 },
  )()
