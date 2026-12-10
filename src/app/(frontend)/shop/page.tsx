import { getCategories, getProducts } from '@/lib/commerce'
import { ShopCatalog } from '@/components/shop-catalog'

export const revalidate = 60

export default async function ShopPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()])
  return <ShopCatalog products={products} categories={categories} />
}
