import { unstable_cache } from 'next/cache'
import { getPayloadClient, findBySlug } from '@/lib/payload'
import type { StoreProduct } from '@/lib/store-types'

export const getProducts = unstable_cache(
  async (): Promise<StoreProduct[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'products',
      overrideAccess: false,
      depth: 1,
      limit: 100,
      sort: '-createdAt',
      where: { availability: { not_equals: 'archived' } },
    })
    return result.docs as unknown as StoreProduct[]
  },
  ['offgrid-products-v5'],
  { tags: ['products'] },
)

export const getProductBySlug = (slug: string) =>
  unstable_cache(
    async () =>
      (await findBySlug('products', slug, { depth: 2 })) as unknown as StoreProduct | null,
    [`offgrid-product-v5-${slug}`],
    { tags: ['products', `product:${slug}`] },
  )()
