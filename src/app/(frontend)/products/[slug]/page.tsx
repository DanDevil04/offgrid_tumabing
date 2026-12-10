import { notFound } from 'next/navigation'
import { ProductGallery } from '@/components/product-gallery'
import { ProductPurchase } from '@/components/product-purchase'
import { getProductBySlug, getProducts } from '@/lib/commerce'
import { imageAlt, imageUrl } from '@/lib/store-types'

export async function generateStaticParams() {
  const products = await getProducts()
  return products.map((product) => ({ slug: product.slug }))
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) notFound()
  const firstLegacyGalleryImage = product.gallery?.[0]?.image
  const firstImage = product.productOnlyImage ?? product.image
  const firstSrc = imageUrl(firstImage)
  const secondImage = product.modelImage ?? firstLegacyGalleryImage ?? null
  const secondSrc = secondImage ? imageUrl(secondImage) : ''
  const extraGallery = (product.gallery ?? []).slice(product.modelImage ? 0 : 1)
  const seenSrcs = new Set([firstSrc, secondSrc].filter(Boolean))
  const images = [
    {
      src: firstSrc,
      alt: imageAlt(firstImage, `${product.name}, product-only view`),
      label: 'Product',
    },
    ...(secondSrc && secondSrc !== firstSrc
      ? [
          {
            src: secondSrc,
            alt: imageAlt(secondImage!, `${product.name}, on-model view`),
            label: 'On model',
          },
        ]
      : []),
    ...extraGallery.flatMap((entry, idx) => {
      const src = imageUrl(entry.image)
      if (!src || seenSrcs.has(src)) return []
      seenSrcs.add(src)
      return [
        {
          src,
          alt: imageAlt(entry.image, `${product.name}, view ${idx + 3}`),
          label: `View ${String(idx + 3).padStart(2, '0')}`,
        },
      ]
    }),
  ].filter((image) => image.src)

  return (
    <main className="mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-14">
      <div className="grid gap-10 lg:grid-cols-[1.45fr_.75fr] lg:gap-16">
        <ProductGallery images={images} productName={product.name} />
        <aside className="lg:sticky lg:top-28 lg:h-fit">
          <ProductPurchase product={product} />
        </aside>
      </div>
    </main>
  )
}
