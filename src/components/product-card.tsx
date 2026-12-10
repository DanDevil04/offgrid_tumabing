import Link from 'next/link'
import type { StoreProduct } from '@/lib/store-types'
import { categoryName, imageAlt, imageUrl, primaryProductImage } from '@/lib/store-types'
import { ProductImage } from '@/components/product-image'

export function ProductCard({
  product,
  priority = false,
}: {
  product: StoreProduct
  priority?: boolean
}) {
  const image = primaryProductImage(product)
  const url = imageUrl(image)
  return (
    <article className="group min-w-0">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/5] overflow-hidden bg-[#e8e8e3]"
      >
        {url ? (
          <ProductImage
            src={url}
            alt={imageAlt(image, product.name)}
            priority={priority}
            sizes="(max-width: 768px) 50vw, 25vw"
            foregroundClassName="transition-transform duration-700 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full place-items-center text-xs uppercase tracking-widest text-black/30">
            Image coming soon
          </div>
        )}
        {product.newArrival && (
          <span className="absolute left-3 top-3 z-10 bg-white px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-widest">
            New
          </span>
        )}
      </Link>
      <div className="flex items-start justify-between gap-3 pt-4">
        <div>
          <Link href={`/products/${product.slug}`} className="text-sm font-bold uppercase">
            {product.name}
          </Link>
          <p className="mt-1 text-xs capitalize text-black/45">{categoryName(product.category)}</p>
        </div>
        <p className="shrink-0 text-sm font-semibold">₱{product.price.toLocaleString('en-PH')}</p>
      </div>
    </article>
  )
}
