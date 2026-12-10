import Image from 'next/image'
import Link from 'next/link'
import { getProducts } from '@/lib/commerce'
import { imageAlt, imageUrl, onModelProductImage } from '@/lib/store-types'

export default async function AboutPage() {
  const products = await getProducts()
  const first = products[1] ?? products[0]
  const second = products[4] ?? products[0]
  const firstImage = first ? onModelProductImage(first) : null
  const secondImage = second ? onModelProductImage(second) : null
  return (
    <main>
      <section className="grid min-h-[72vh] bg-[#151515] text-white md:grid-cols-2">
        <div className="flex flex-col justify-end px-6 py-16 md:px-[10%] md:py-20">
          <p className="text-[10px] font-bold uppercase tracking-[.3em] text-white/40">
            Independent / Manila / Since 2026
          </p>
          <h1 className="mt-6 text-6xl font-black uppercase leading-[.82] tracking-[-.065em] md:text-8xl">
            Find your
            <br />
            own way.
          </h1>
          <p className="mt-8 max-w-lg text-sm leading-7 text-white/55">
            OFFGRID is an independent Philippine streetwear label for people who move beyond the
            expected. We design considered uniforms for the city—premium fabric, relaxed silhouettes
            and no unnecessary noise.
          </p>
        </div>
        <div className="relative min-h-[55vh] bg-[#292929]">
          {first && firstImage && imageUrl(firstImage) && (
            <Image
              src={imageUrl(firstImage)}
              alt={imageAlt(firstImage, 'OFFGRID streetwear editorial')}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover grayscale"
            />
          )}
        </div>
      </section>
      <section className="mx-auto grid max-w-[1200px] gap-14 px-5 py-20 md:grid-cols-[.8fr_1.2fr] md:px-8 md:py-28">
        <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
          Our approach
        </p>
        <div>
          <h2 className="text-4xl font-black uppercase leading-tight tracking-[-.05em] md:text-6xl">
            Fewer pieces.
            <br />
            Better decisions.
          </h2>
          <p className="mt-8 max-w-2xl text-sm leading-7 text-black/55">
            Every OFFGRID piece begins with how it moves, layers and lasts. We work in a controlled
            monochrome palette, refine proportions over trends and build details around real daily
            use. The result is streetwear that stays relevant after the drop ends.
          </p>
        </div>
      </section>
      <section className="grid bg-[#e9e9e3] md:grid-cols-2">
        <div className="relative min-h-[55vh]">
          {second && secondImage && imageUrl(secondImage) && (
            <Image
              src={imageUrl(secondImage)}
              alt={imageAlt(secondImage, 'OFFGRID daily uniform')}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          )}
        </div>
        <div className="flex flex-col justify-center px-6 py-16 md:px-[12%]">
          <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
            Built for movement
          </p>
          <h2 className="mt-5 text-4xl font-black uppercase tracking-[-.05em]">
            The daily uniform.
          </h2>
          <p className="mt-6 text-sm leading-7 text-black/55">
            Designed in Manila and worn everywhere. OFFGRID connects online and physical retail so
            the same collection, stock and service follow you across both worlds.
          </p>
          <Link
            href="/shop"
            className="mt-8 w-fit bg-black px-7 py-4 text-xs font-bold uppercase tracking-widest text-white"
          >
            Shop the collection
          </Link>
        </div>
      </section>
    </main>
  )
}
