import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import { EXPANSION_PRODUCTS } from './catalog-expansion'

if (existsSync('.env')) {
  process.loadEnvFile('.env')
}

function parseLimitArg(): number {
  const arg = process.argv.find((entry) => entry.startsWith('--limit='))
  if (!arg) return Number.POSITIVE_INFINITY
  const parsed = Number.parseInt(arg.split('=')[1] ?? '', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : Number.POSITIVE_INFINITY
}

const BASE_SLUGS = [
  'terminal-carry-tote',
  'signal-rib-beanie',
  'circuit-sling-bag',
  'night-route-cap',
]

async function uploadImage(
  payload: Awaited<ReturnType<typeof getPayload>>,
  filePath: string,
  filename: string,
  alt: string,
) {
  const data = await readFile(filePath)
  return payload.create({
    collection: 'media',
    overrideAccess: true,
    data: { alt },
    file: {
      data,
      mimetype: 'image/jpeg',
      name: filename,
      size: data.byteLength,
    },
  })
}

async function seedExpansion() {
  const limit = parseLimitArg()
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config })

  // Ensure all required categories exist without modifying existing ones
  const requiredCategories = [
    { name: 'Outerwear', slug: 'outerwear', sortOrder: 1, description: 'Technical shells and field jackets.' },
    { name: 'Tees', slug: 'tees', sortOrder: 2, description: 'Heavyweight 280gsm boxy graphic tees and oversized shirts.' },
    { name: 'Hoodies & Sweatshirts', slug: 'hoodies', sortOrder: 3, description: 'Heavyweight French terry hoodies and crewnecks.' },
    { name: 'Bottoms', slug: 'bottoms', sortOrder: 4, description: 'Articulated cargo pants, baggy jeans, joggers, and utility shorts.' },
    { name: 'Accessories', slug: 'accessories', sortOrder: 5, description: 'Ripstop bags, caps, beanies, and field gear.' },
  ]

  const existingCats = await payload.find({ collection: 'categories', limit: 50, overrideAccess: true })
  const categoryIds: Record<string, number> = {}
  for (const cat of existingCats.docs) {
    if (cat.slug) categoryIds[cat.slug] = cat.id
  }

  for (const cat of requiredCategories) {
    if (!categoryIds[cat.slug]) {
      const created = await payload.create({
        collection: 'categories',
        overrideAccess: true,
        data: { ...cat, active: true },
      })
      categoryIds[cat.slug] = created.id
      console.log(`Created category: ${cat.name}`)
    }
  }

  const shouldPrune = process.argv.includes('--prune')
  // Fetch existing products by slug & SKU so we never overwrite or duplicate
  const existingProducts = await payload.find({ collection: 'products', limit: 500, overrideAccess: true })
  const allowedSlugs = new Set([...BASE_SLUGS, ...EXPANSION_PRODUCTS.map((p) => p.slug)])
  let pruned = 0
  if (shouldPrune) {
    for (const prod of existingProducts.docs) {
      if (!prod.slug || !allowedSlugs.has(prod.slug)) {
        await payload.delete({ collection: 'products', id: prod.id, overrideAccess: true })
        pruned++
      }
    }
    if (pruned > 0) console.log(`Pruned ${pruned} non-allowlisted products`)
  }
  const existingSlugs = new Set(existingProducts.docs.filter((p) => allowedSlugs.has(p.slug ?? '')).map((p) => p.slug))
  const existingSkus = new Set(existingProducts.docs.filter((p) => allowedSlugs.has(p.slug ?? '')).map((p) => p.sku))

  let added = 0
  let skippedExisting = 0
  let pendingAssets = 0

  for (const item of EXPANSION_PRODUCTS) {
    if (existingSlugs.has(item.slug) || existingSkus.has(item.sku)) {
      skippedExisting++
      continue
    }

    const studioPath = path.resolve('seed-assets', 'expansion', `${item.slug}-studio.jpg`)
    const modelPath = path.resolve('seed-assets', 'expansion', `${item.slug}-model.jpg`)

    if (!existsSync(studioPath)) {
      pendingAssets++
      continue
    }

    if (added >= limit) {
      pendingAssets++
      continue
    }

    const studioMedia = await uploadImage(
      payload,
      studioPath,
      `${item.slug}-studio.jpg`,
      `${item.name} — studio product view`,
    )
    const modelMedia = existsSync(modelPath)
      ? await uploadImage(
          payload,
          modelPath,
          `${item.slug}-model.jpg`,
          `${item.name} — worn on model`,
        )
      : null

    const created = await payload.create({
      collection: 'products',
      overrideAccess: true,
      data: {
        name: item.name,
        slug: item.slug,
        sku: item.sku,
        category: categoryIds[item.categorySlug],
        description: item.description,
        price: item.price,
        compareAtPrice: item.compareAtPrice,
        image: studioMedia.id,
        productOnlyImage: studioMedia.id,
        ...(modelMedia ? { modelImage: modelMedia.id } : {}),
        availability: 'active',
        featured: item.featured,
        newArrival: item.newArrival,
        popularity: item.popularity,
        variants: item.variants,
      },
    })

    if (!created.id || !created.productOnlyImage) {
      throw new Error(`Verification failed for imported product ${item.slug}`)
    }

    added++
    console.log(`Added & verified product: ${item.name} (${item.sku})`)
  }

  console.log(
    `Expansion sync complete: ${added} added, ${skippedExisting} already in DB, ${pendingAssets} awaiting studio+model image pairs.`,
  )
  process.exit(0)
}

seedExpansion().catch((err) => {
  console.error('Expansion seed failed:', err)
  process.exit(1)
})
