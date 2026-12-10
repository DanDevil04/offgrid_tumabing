import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@libsql/client'
import { getPayload } from 'payload'

if (existsSync('.env')) {
  process.loadEnvFile('.env')
}

async function migrate() {
  const dbUrl = process.env.DATABASE_URL || ''
  if (!dbUrl.startsWith('postgres')) {
    throw new Error('DATABASE_URL must point to Supabase Postgres (postgresql://...) before running migrate:supabase.')
  }
  if (!existsSync('offgrid.db')) {
    throw new Error('Local offgrid.db not found.')
  }

  const sqlite = createClient({ url: 'file:./offgrid.db' })
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config })

  // 1. Admins (preserve emails/roles; default password if creating fresh)
  const localAdmins = await sqlite.execute('SELECT id, email, name, role FROM admins')
  const existingAdmins = await payload.find({ collection: 'admins', limit: 100, overrideAccess: true })
  const adminEmails = new Set(existingAdmins.docs.map((a) => a.email))
  for (const row of localAdmins.rows) {
    const email = String(row.email)
    if (adminEmails.has(email)) continue
    await payload.create({
      collection: 'admins',
      overrideAccess: true,
      data: {
        email,
        name: row.name ? String(row.name) : 'OFFGRID Admin',
        role: (row.role ? String(row.role) : 'admin') as 'admin' | 'manager' | 'staff',
        password: email.includes('staff') ? 'offgrid-staff-2026' : 'offgrid-admin-2026',
      } as never,
    })
    console.log(`Migrated admin: ${email}`)
  }

  // 2. Users (customers)
  const localUsers = await sqlite.execute(
    'SELECT id, email, name, phone, role, address_line1, address_barangay, address_city, address_province, address_postal_code FROM users',
  )
  const existingUsers = await payload.find({ collection: 'users', limit: 500, overrideAccess: true })
  const userIdMap = new Map<number, number>()
  const userByEmail = new Map(existingUsers.docs.map((u) => [u.email, u.id]))
  for (const row of localUsers.rows) {
    const oldId = Number(row.id)
    const email = String(row.email)
    if (userByEmail.has(email)) {
      userIdMap.set(oldId, userByEmail.get(email)!)
      continue
    }
    const created = await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: {
        email,
        name: String(row.name),
        phone: row.phone ? String(row.phone) : undefined,
        role: (row.role ? String(row.role) : 'customer') as 'customer' | 'staff',
        password: 'offgrid-user-2026',
        address: {
          line1: row.address_line1 ? String(row.address_line1) : undefined,
          barangay: row.address_barangay ? String(row.address_barangay) : undefined,
          city: row.address_city ? String(row.address_city) : undefined,
          province: row.address_province ? String(row.address_province) : undefined,
          postalCode: row.address_postal_code ? String(row.address_postal_code) : undefined,
        },
      } as never,
    })
    userIdMap.set(oldId, created.id)
    console.log(`Migrated customer: ${email}`)
  }

  // 3. Categories
  const localCats = await sqlite.execute('SELECT id, name, slug, description, sort_order, active FROM categories')
  const existingCats = await payload.find({ collection: 'categories', limit: 100, overrideAccess: true })
  const catIdMap = new Map<number, number>()
  const catBySlug = new Map(existingCats.docs.map((c) => [c.slug, c.id]))
  for (const row of localCats.rows) {
    const oldId = Number(row.id)
    const slug = String(row.slug)
    if (catBySlug.has(slug)) {
      catIdMap.set(oldId, catBySlug.get(slug)!)
      continue
    }
    const created = await payload.create({
      collection: 'categories',
      overrideAccess: true,
      data: {
        name: String(row.name),
        slug,
        description: row.description ? String(row.description) : undefined,
        sortOrder: Number(row.sort_order ?? 0),
        active: Boolean(row.active ?? 1),
      },
    })
    catIdMap.set(oldId, created.id)
    console.log(`Migrated category: ${slug}`)
  }

  // 4. Media (upload binary files from ./media/ so they persist in Supabase Storage)
  const localMedia = await sqlite.execute('SELECT id, alt, filename, mime_type FROM media')
  const existingMedia = await payload.find({ collection: 'media', limit: 500, overrideAccess: true })
  const mediaIdMap = new Map<number, number>()
  const mediaByFilename = new Map(existingMedia.docs.map((m) => [m.filename, m.id]))
  for (const row of localMedia.rows) {
    const oldId = Number(row.id)
    const filename = String(row.filename)
    if (mediaByFilename.has(filename)) {
      mediaIdMap.set(oldId, mediaByFilename.get(filename)!)
      continue
    }
    const filePath = path.resolve('media', filename)
    if (!existsSync(filePath)) {
      console.warn(`Skipping missing local media file: ${filePath}`)
      continue
    }
    const data = await readFile(filePath)
    const created = await payload.create({
      collection: 'media',
      overrideAccess: true,
      data: { alt: row.alt ? String(row.alt) : filename },
      file: {
        data,
        mimetype: row.mime_type ? String(row.mime_type) : 'image/jpeg',
        name: filename,
        size: data.byteLength,
      },
    })
    mediaIdMap.set(oldId, created.id)
    console.log(`Uploaded media: ${filename} -> id ${created.id}`)
  }

  // 5. Products + Variants + Gallery (as-is)
  const localProducts = await sqlite.execute(
    'SELECT id, name, slug, sku, category_id, description, price, compare_at_price, image_id, product_only_image_id, model_image_id, availability, featured, new_arrival, popularity FROM products ORDER BY id ASC',
  )
  const existingProducts = await payload.find({ collection: 'products', limit: 500, overrideAccess: true })
  const existingProductSlugs = new Set(existingProducts.docs.map((p) => p.slug))
  const productIdMap = new Map<number, number>()
  for (const p of existingProducts.docs) {
    // match by slug if already present
    const localMatch = localProducts.rows.find((r) => String(r.slug) === p.slug)
    if (localMatch) productIdMap.set(Number(localMatch.id), p.id)
  }

  for (const row of localProducts.rows) {
    const oldId = Number(row.id)
    const slug = String(row.slug)
    if (existingProductSlugs.has(slug)) continue

    const varRows = await sqlite.execute({
      sql: 'SELECT size, color, color_hex, online_stock, store_stock FROM products_variants WHERE _parent_id = ? ORDER BY _order ASC',
      args: [oldId],
    })
    const galRows = await sqlite.execute({
      sql: 'SELECT image_id FROM products_gallery WHERE _parent_id = ? ORDER BY _order ASC',
      args: [oldId],
    })

    const created = await payload.create({
      collection: 'products',
      overrideAccess: true,
      data: {
        name: String(row.name),
        slug,
        sku: String(row.sku),
        category: catIdMap.get(Number(row.category_id))!,
        description: String(row.description),
        price: Number(row.price),
        compareAtPrice: row.compare_at_price != null ? Number(row.compare_at_price) : undefined,
        image: mediaIdMap.get(Number(row.image_id))!,
        productOnlyImage:
          row.product_only_image_id != null
            ? mediaIdMap.get(Number(row.product_only_image_id))
            : undefined,
        modelImage:
          row.model_image_id != null ? mediaIdMap.get(Number(row.model_image_id)) : undefined,
        gallery: galRows.rows
          .map((g) => ({ image: mediaIdMap.get(Number(g.image_id)) }))
          .filter((g): g is { image: number } => Boolean(g.image)),
        availability: (row.availability ? String(row.availability) : 'active') as
          | 'active'
          | 'sold-out'
          | 'archived',
        featured: Boolean(row.featured),
        newArrival: Boolean(row.new_arrival),
        popularity: Number(row.popularity ?? 0),
        variants: varRows.rows.map((v) => ({
          size: String(v.size) as 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'ONE SIZE',
          color: String(v.color),
          colorHex: String(v.color_hex),
          onlineStock: Number(v.online_stock),
          storeStock: Number(v.store_stock),
        })),
      },
    })
    productIdMap.set(oldId, created.id)
    console.log(`Migrated product: ${created.name} (${created.sku})`)
  }

  // 6. System Settings
  const localSettings = await sqlite.execute('SELECT * FROM system_settings LIMIT 1')
  if (localSettings.rows.length > 0) {
    const s = localSettings.rows[0]
    await payload.updateGlobal({
      slug: 'system-settings',
      overrideAccess: true,
      data: {
        storeName: s.store_name ? String(s.store_name) : 'OFFGRID',
        supportEmail: s.support_email ? String(s.support_email) : 'support@offgrid.ph',
        supportPhone: s.support_phone ? String(s.support_phone) : '+63 917 555 0147',
        freeShippingThreshold: Number(s.free_shipping_threshold ?? 3000),
        standardShippingFee: Number(s.standard_shipping_fee ?? 150),
        lowStockThreshold: Number(s.low_stock_threshold ?? 5),
        physicalStoreName: s.physical_store_name ? String(s.physical_store_name) : 'OFFGRID Manila Flagship',
        physicalStoreAddress: s.physical_store_address ? String(s.physical_store_address) : 'Manila',
        gcash: {
          accountName: s.gcash_account_name ? String(s.gcash_account_name) : undefined,
          accountNumber: s.gcash_account_number ? String(s.gcash_account_number) : undefined,
          instructions: s.gcash_instructions ? String(s.gcash_instructions) : undefined,
        },
        maya: {
          accountName: s.maya_account_name ? String(s.maya_account_name) : undefined,
          accountNumber: s.maya_account_number ? String(s.maya_account_number) : undefined,
          instructions: s.maya_instructions ? String(s.maya_instructions) : undefined,
        },
        codInstructions: s.cod_instructions ? String(s.cod_instructions) : undefined,
        manualPaymentDueHours: Number(s.manual_payment_due_hours ?? 48),
        maintenanceMode: Boolean(s.maintenance_mode),
      },
    })
    console.log('Migrated system-settings')
  }

  console.log('Supabase migration complete!')
  process.exit(0)
}

migrate().catch((err) => {
  console.error('Migration failed:', err)
  process.exit(1)
})
