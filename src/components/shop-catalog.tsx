'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  categoryName,
  categorySlug,
  type StoreCategory,
  type StoreProduct,
} from '@/lib/store-types'
import { ProductCard } from '@/components/product-card'
import { Icon } from '@/components/icons'

const LEGACY_CATEGORY_ALIASES: Record<string, string> = {
  't-shirts': 'tees',
  'oversized-shirts': 'tees',
  pants: 'bottoms',
}

function normalizeRequestedCategory(slug: string, validSlugs: Set<string>): string {
  const mapped = LEGACY_CATEGORY_ALIASES[slug] ?? slug
  if (mapped === 'all' || validSlugs.has(mapped)) return mapped
  return 'all'
}

export function ShopCatalog({
  products,
  categories: dbCategories = [],
  initialCategory = 'all',
  initialSort = 'newest',
}: {
  products: StoreProduct[]
  categories?: StoreCategory[]
  initialCategory?: string
  initialSort?: string
}) {
  const categoryOptions = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>()
    for (const product of products) {
      const slug = categorySlug(product.category)
      if (!slug) continue
      const existing = counts.get(slug)
      counts.set(slug, {
        label: existing?.label ?? categoryName(product.category),
        count: (existing?.count ?? 0) + 1,
      })
    }

    const pills: Array<[string, string]> = [['all', 'All']]
    const added = new Set<string>(['all'])

    for (const cat of dbCategories) {
      if (!cat.slug || added.has(cat.slug)) continue
      if ((counts.get(cat.slug)?.count ?? 0) > 0) {
        pills.push([cat.slug, cat.name])
        added.add(cat.slug)
      }
    }

    for (const [slug, info] of counts.entries()) {
      if (!added.has(slug) && info.count > 0) {
        pills.push([slug, info.label])
        added.add(slug)
      }
    }

    return pills
  }, [products, dbCategories])

  const validCategorySlugs = useMemo(
    () => new Set(categoryOptions.map(([slug]) => slug)),
    [categoryOptions],
  )

  const priceCeiling = useMemo(
    () => Math.max(5000, ...products.map((product) => Math.ceil(product.price / 500) * 500)),
    [products],
  )

  const [category, setCategory] = useState(() =>
    normalizeRequestedCategory(initialCategory, validCategorySlugs),
  )
  const [sort, setSort] = useState(initialSort)
  const [query, setQuery] = useState('')
  const [size, setSize] = useState('all')
  const [maxPrice, setMaxPrice] = useState(priceCeiling)

  useEffect(() => {
    setMaxPrice((prev) => (prev < priceCeiling && prev === 5000 ? priceCeiling : prev))
  }, [priceCeiling])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requestedCategory = params.get('category')
    const requestedSort = params.get('sort')
    if (requestedCategory) {
      setCategory(normalizeRequestedCategory(requestedCategory, validCategorySlugs))
    }
    if (requestedSort) setSort(requestedSort)
  }, [validCategorySlugs])

  const visible = useMemo(
    () =>
      products
        .filter((product) => category === 'all' || categorySlug(product.category) === category)
        .filter(
          (product) =>
            !query ||
            `${product.name} ${product.description}`.toLowerCase().includes(query.toLowerCase()),
        )
        .filter(
          (product) =>
            size === 'all' || (product.variants ?? []).some((variant) => variant.size === size),
        )
        .filter((product) => product.price <= maxPrice)
        .sort((a, b) =>
          sort === 'price-low'
            ? a.price - b.price
            : sort === 'price-high'
              ? b.price - a.price
              : sort === 'popularity'
                ? b.popularity - a.popularity
                : Number(b.newArrival) - Number(a.newArrival),
        ),
    [products, category, query, size, maxPrice, sort],
  )

  return (
    <main className="mx-auto min-h-screen max-w-[1440px] px-5 py-12 md:px-8 md:py-16">
      <div className="flex flex-col justify-between gap-7 border-b border-black pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.28em] text-black/45">
            OFFGRID Catalogue / 2026
          </p>
          <h1 className="mt-3 text-5xl font-black uppercase tracking-[-.06em] md:text-8xl">
            Shop all
          </h1>
        </div>
        <p className="max-w-sm text-sm leading-6 text-black/55">
          Essential silhouettes, heavyweight fabrics and considered details for moving through the
          city.
        </p>
      </div>
      <div className="sticky top-18 z-30 -mx-5 border-b border-black/10 bg-[#f7f7f3]/95 px-5 py-4 backdrop-blur md:mx-0 md:px-0">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categoryOptions.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={`shrink-0 rounded-full border px-4 py-2 text-[10px] font-bold uppercase tracking-wider ${category === value ? 'border-black bg-black text-white' : 'border-black/15 hover:border-black'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-10 pt-8 md:grid-cols-[220px_1fr]">
        <aside className="space-y-8">
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-[.18em]">Search</span>
            <div className="mt-3 flex border-b border-black/30">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Product name..."
                className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
              />
              <Icon name="search" className="h-4 w-4" />
            </div>
          </label>
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-[.18em]">Size</span>
            <select
              value={size}
              onChange={(event) => setSize(event.target.value)}
              className="mt-3 w-full border border-black/15 bg-transparent px-3 py-3 text-xs"
            >
              <option value="all">All sizes</option>
              {['S', 'M', 'L', 'XL', 'XXL', 'ONE SIZE'].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="flex justify-between text-[10px] font-bold uppercase tracking-[.18em]">
              <span>Max price</span>
              <span>₱{maxPrice.toLocaleString()}</span>
            </span>
            <input
              type="range"
              min="500"
              max={priceCeiling}
              step="100"
              value={maxPrice}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
              className="mt-4 w-full accent-black"
            />
          </label>
        </aside>
        <section>
          <div className="mb-6 flex items-center justify-between text-xs text-black/45">
            <span>{visible.length} PRODUCTS</span>
            <label className="flex items-center gap-3">
              <span className="hidden sm:inline">SORT BY</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="bg-transparent font-bold text-black outline-none"
              >
                <option value="newest">Newest</option>
                <option value="popularity">Popularity</option>
                <option value="price-low">Price: Low to high</option>
                <option value="price-high">Price: High to low</option>
              </select>
            </label>
          </div>
          {visible.length ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-3 lg:gap-x-5">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="grid min-h-80 place-items-center border border-dashed border-black/20 text-center">
              <div>
                <p className="font-bold uppercase">No products found</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setCategory('all')
                    setSize('all')
                    setMaxPrice(priceCeiling)
                  }}
                  className="mt-3 border-b border-black text-xs font-bold uppercase"
                >
                  Clear filters
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
