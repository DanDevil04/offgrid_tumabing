import { getProducts } from '@/lib/commerce'
import { ShopCatalog } from '@/components/shop-catalog'

export default async function ShopPage() {
  const products = await getProducts()
  return <ShopCatalog products={products} />
}
