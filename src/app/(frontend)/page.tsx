import Image from 'next/image'
import Link from 'next/link'
import { ProductCard } from '@/components/product-card'
import { Icon } from '@/components/icons'
import { getProducts } from '@/lib/commerce'
import { imageAlt, imageUrl, onModelProductImage, primaryProductImage } from '@/lib/store-types'

export default async function HomePage() {
  const products = await getProducts()
  const hero = products[0]
  const heroImage = hero ? onModelProductImage(hero) : null
  const featured = products.filter((product) => product.featured).slice(0, 4)
  const arrivals = products.filter((product) => product.newArrival).slice(0, 4)
  const storyImage = products[2] ? primaryProductImage(products[2]) : null

  return (
    <main>
      <section className="relative min-h-[78vh] overflow-hidden bg-[#d7d7d0] md:min-h-[calc(100vh-104px)]">
        {hero && heroImage && imageUrl(heroImage) ? (
          <Image
            src={imageUrl(heroImage)}
            alt={imageAlt(heroImage, hero.name)}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center brightness-[.72]"
          />
        ) : (
          <div className="absolute inset-0 bg-[linear-gradient(135deg,#d6d4ce,#99968f)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-black/10" />
        <div className="relative mx-auto flex min-h-[78vh] max-w-[1440px] flex-col justify-end px-5 pb-12 text-white md:min-h-[calc(100vh-104px)] md:px-8 md:pb-16">
          <p className="mb-5 text-[10px] font-bold uppercase tracking-[.32em]">
            OFFGRID / DROP 01 — MANILA
          </p>
          <h1 className="max-w-5xl text-[clamp(4rem,11vw,10rem)] font-black leading-[.78] tracking-[-.075em]">
            FIND YOUR
            <br />
            OWN WAY.
          </h1>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link
              href="/shop"
              className="inline-flex items-center gap-12 bg-white px-6 py-4 text-xs font-bold uppercase tracking-[.16em] text-black transition hover:bg-black hover:text-white"
            >
              Shop the drop <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <span className="max-w-xs text-xs leading-5 text-white/65">
              Built for the city. Designed for wherever you go next.
            </span>
          </div>
        </div>
        <span className="absolute right-8 top-8 hidden text-[10px] font-bold uppercase tracking-[.22em] text-white/60 md:block">
          35.6762° N / 139.6503° E
        </span>
      </section>

      <div className="overflow-hidden border-y border-black bg-black py-3 text-white">
        <div className="marquee-track flex w-max whitespace-nowrap text-[10px] font-bold uppercase tracking-[.28em]">
          {Array.from({ length: 8 }).map((_, index) => (
            <span key={index} className="mx-8">
              No maps. No rules. Own your direction.
            </span>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-[1440px] px-5 py-20 md:px-8 md:py-28">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.25em] text-black/45">
              Fresh from the studio
            </p>
            <h2 className="mt-2 text-4xl font-black uppercase tracking-[-.05em] md:text-6xl">
              New arrivals
            </h2>
          </div>
          <Link
            href="/shop?sort=newest"
            className="hidden border-b border-black pb-1 text-xs font-bold uppercase tracking-widest sm:block"
          >
            View all
          </Link>
        </div>
        {arrivals.length ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-5">
            {arrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyProducts />
        )}
      </section>

      <section className="grid bg-[#171717] text-white md:grid-cols-2" id="story">
        <div className="relative min-h-[60vh] overflow-hidden bg-[#252525]">
          {products[2] && storyImage && imageUrl(storyImage) && (
            <Image
              src={imageUrl(storyImage)}
              alt={imageAlt(storyImage, products[2].name)}
              fill
              sizes="50vw"
              className="object-cover grayscale"
            />
          )}
        </div>
        <div className="flex flex-col justify-center px-6 py-20 md:px-[10%]">
          <p className="text-[10px] font-bold uppercase tracking-[.3em] text-white/40">
            About OFFGRID
          </p>
          <h2 className="mt-6 text-5xl font-black uppercase leading-[.9] tracking-[-.055em] md:text-7xl">
            Not made
            <br />
            to fit in.
          </h2>
          <p className="mt-8 max-w-lg text-sm leading-7 text-white/55">
            OFFGRID is an independent streetwear label born in Manila. We make considered essentials
            for people who move beyond the expected—premium fabrics, relaxed silhouettes, no
            unnecessary noise.
          </p>
          <Link
            href="/shop"
            className="mt-10 inline-flex w-fit items-center gap-5 border-b border-white pb-2 text-xs font-bold uppercase tracking-widest"
          >
            Explore the collection <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-20 md:px-8 md:py-28">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.25em] text-black/45">
              Community favorites
            </p>
            <h2 className="mt-2 text-4xl font-black uppercase tracking-[-.05em] md:text-6xl">
              Most wanted
            </h2>
          </div>
          <Link
            href="/shop?sort=popularity"
            className="hidden border-b border-black pb-1 text-xs font-bold uppercase tracking-widest sm:block"
          >
            Shop best sellers
          </Link>
        </div>
        {featured.length ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-5">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyProducts />
        )}
      </section>

      <section className="border-t border-black/10 px-5 py-16 text-center md:py-24">
        <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/45">Our promise</p>
        <h2 className="mx-auto mt-5 max-w-5xl text-3xl font-black uppercase leading-tight tracking-[-.045em] md:text-6xl">
          Designed in Manila. Built with intention. Worn everywhere.
        </h2>
      </section>
    </main>
  )
}

function EmptyProducts() {
  return (
    <div className="border border-dashed border-black/20 px-6 py-16 text-center">
      <p className="text-sm font-bold uppercase">The next drop is being prepared.</p>
      <p className="mt-2 text-xs text-black/45">
        Check back soon or manage products in the OFFGRID admin.
      </p>
    </div>
  )
}
