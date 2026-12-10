import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'

if (existsSync('.env')) {
  process.loadEnvFile('.env')
}

async function uploadSeedImage(
  payload: Awaited<ReturnType<typeof getPayload>>,
  filename: string,
  alt: string,
) {
  const filePath = path.resolve('seed-assets', filename)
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

async function seed() {
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config })

  // 1. Seed Admin & Staff
  const existingAdmins = await payload.find({ collection: 'admins', limit: 10, overrideAccess: true })
  if (!existingAdmins.docs.some((a) => a.email === 'admin@offgrid.ph')) {
    await payload.create({
      collection: 'admins',
      overrideAccess: true,
      data: {
        email: 'admin@offgrid.ph',
        password: 'offgrid-admin-2026',
        name: 'OFFGRID Admin',
        role: 'admin',
      } as never,
    })
    console.log('Created admin: admin@offgrid.ph / offgrid-admin-2026')
  }
  if (!existingAdmins.docs.some((a) => a.email === 'staff@offgrid.ph')) {
    await payload.create({
      collection: 'admins',
      overrideAccess: true,
      data: {
        email: 'staff@offgrid.ph',
        password: 'offgrid-staff-2026',
        name: 'OFFGRID Store Staff',
        role: 'staff',
      } as never,
    })
    console.log('Created staff: staff@offgrid.ph / offgrid-staff-2026')
  }

  // 2. Seed Customer User
  const existingUsers = await payload.find({ collection: 'users', limit: 1, overrideAccess: true })
  if (existingUsers.totalDocs === 0) {
    await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: {
        email: 'demo@offgrid.ph',
        password: 'offgrid-user-2026',
        name: 'Demo Customer',
        phone: '+63 917 555 0100',
        address: {
          line1: '142 Escolta St',
          barangay: 'Binondo',
          city: 'Manila',
          province: 'Metro Manila',
          postalCode: '1006',
        },
      } as never,
    })
    console.log('Created customer: demo@offgrid.ph / offgrid-user-2026')
  }

  // 3. Seed Categories
  const existingCats = await payload.find({ collection: 'categories', limit: 10, overrideAccess: true })
  const categoryIds: Record<string, number | string> = {}

  if (existingCats.totalDocs === 0) {
    const categories = [
      { name: 'Outerwear', slug: 'outerwear', sortOrder: 1, description: 'Technical shells and field jackets.' },
      { name: 'Tees', slug: 'tees', sortOrder: 2, description: 'Heavyweight 280gsm boxy graphic tees.' },
      { name: 'Bottoms', slug: 'bottoms', sortOrder: 3, description: 'Articulated cargo and utility trousers.' },
      { name: 'Accessories', slug: 'accessories', sortOrder: 4, description: 'Ripstop bags, caps, and field gear.' },
    ]
    for (const cat of categories) {
      const created = await payload.create({
        collection: 'categories',
        overrideAccess: true,
        data: { ...cat, active: true },
      })
      categoryIds[cat.slug] = created.id
    }
    console.log('Created 4 categories')
  } else {
    for (const cat of existingCats.docs) {
      if (cat.slug) categoryIds[cat.slug] = cat.id
    }
  }

  // 4. Replace placeholder products with Figma-matched catalog
  const existingProducts = await payload.find({ collection: 'products', limit: 100, overrideAccess: true })
  const hasFigmaCatalog = existingProducts.docs.some((p) => p.slug === 'terminal-carry-tote')

  if (!hasFigmaCatalog) {
    for (const old of existingProducts.docs) {
      await payload.delete({ collection: 'products', id: old.id, overrideAccess: true })
    }
    const existingMedia = await payload.find({ collection: 'media', limit: 100, overrideAccess: true })
    for (const m of existingMedia.docs) {
      await payload.delete({ collection: 'media', id: m.id, overrideAccess: true })
    }

    const heroMedia = await uploadSeedImage(
      payload,
      'hero-editorial.jpg',
      'OFFGRID Drop 01 editorial model carrying Terminal Carry Tote',
    )

    // Ordered oldest -> newest so `-createdAt` returns:
    // [0] Terminal Carry Tote (hero), [1] Signal Rib Beanie, [2] Circuit Sling Bag (story), [3] Night Route Cap
    const productDefs = [
      {
        name: 'Night Route Cap',
        slug: 'night-route-cap',
        sku: 'OG-ACC-004',
        categorySlug: 'accessories',
        description:
          'Structured 6-panel cotton-nylon cap with minimal reflective topographic route embroidery and tonal side branding.',
        price: 1090,
        featured: true,
        newArrival: true,
        popularity: 89,
        imageFile: 'night-route-cap.jpg',
        variants: [
          { size: 'ONE SIZE' as const, color: 'Matte Black', colorHex: '#151515', onlineStock: 22, storeStock: 10 },
        ],
      },
      {
        name: 'Circuit Sling Bag',
        slug: 'circuit-sling-bag',
        sku: 'OG-ACC-003',
        categorySlug: 'accessories',
        description:
          'Ergonomic technical crossbody sling with weatherproof diagonal zip, reflective seam piping, and quick-adjust nylon strap.',
        price: 1490,
        featured: true,
        newArrival: true,
        popularity: 93,
        imageFile: 'circuit-sling-bag.jpg',
        variants: [
          { size: 'ONE SIZE' as const, color: 'Obsidian', colorHex: '#171717', onlineStock: 18, storeStock: 8 },
        ],
      },
      {
        name: 'Signal Rib Beanie',
        slug: 'signal-rib-beanie',
        sku: 'OG-ACC-002',
        categorySlug: 'accessories',
        description:
          'Heavy-gauge charcoal heather ribbed knit fisherman beanie finished with a tonal woven OFFGRID cuff patch.',
        price: 990,
        featured: true,
        newArrival: true,
        popularity: 91,
        imageFile: 'signal-rib-beanie.jpg',
        variants: [
          { size: 'ONE SIZE' as const, color: 'Charcoal Heather', colorHex: '#595b5e', onlineStock: 25, storeStock: 12 },
        ],
      },
      {
        name: 'Terminal Carry Tote',
        slug: 'terminal-carry-tote',
        sku: 'OG-ACC-001',
        categorySlug: 'accessories',
        description:
          'Oversized ripstop nylon utility tote built for daily transit, featuring a front mesh cargo pocket with shock-cord toggle and side bottle cinch.',
        price: 1390,
        featured: true,
        newArrival: true,
        popularity: 98,
        imageFile: 'terminal-carry-tote.jpg',
        modelMediaId: heroMedia.id,
        variants: [
          { size: 'ONE SIZE' as const, color: 'Matte Black', colorHex: '#141414', onlineStock: 16, storeStock: 7 },
        ],
      },
    ]

    for (const item of productDefs) {
      const mediaDoc = await uploadSeedImage(payload, item.imageFile, item.name)
      const catId = categoryIds[item.categorySlug]
      await payload.create({
        collection: 'products',
        overrideAccess: true,
        data: {
          name: item.name,
          slug: item.slug,
          sku: item.sku,
          category: catId as number,
          description: item.description,
          price: item.price,
          image: mediaDoc.id,
          productOnlyImage: mediaDoc.id,
          modelImage: item.modelMediaId ?? mediaDoc.id,
          availability: 'active',
          featured: item.featured,
          newArrival: item.newArrival,
          popularity: item.popularity,
          variants: item.variants,
        },
      })
      await new Promise((resolve) => setTimeout(resolve, 25))
    }
    console.log('Seeded 4 Figma-matched products with generated studio & editorial photos')
  }

  // 5. Seed SystemSettings
  await payload.updateGlobal({
    slug: 'system-settings',
    overrideAccess: true,
    data: {
      storeName: 'OFFGRID',
      supportEmail: 'support@offgrid.ph',
      supportPhone: '+63 917 555 0147',
      freeShippingThreshold: 3000,
      standardShippingFee: 150,
      lowStockThreshold: 5,
      physicalStoreName: 'OFFGRID Manila Flagship',
      physicalStoreAddress: 'Escolta Street, Binondo, Manila',
      gcash: {
        accountName: 'OFFGRID Studio Manila',
        accountNumber: '0917 555 0147',
        instructions: 'Send exact total via GCash and upload your screenshot receipt.',
      },
      maya: {
        accountName: 'OFFGRID Studio Manila',
        accountNumber: '0917 555 0147',
        instructions: 'Send exact total via Maya and upload your screenshot receipt.',
      },
    },
  })
  console.log('Seed completed successfully.')
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
