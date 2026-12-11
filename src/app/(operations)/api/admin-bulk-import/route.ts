import { NextResponse } from 'next/server'
import { getPayloadAdmin } from '@/lib/admin-auth'
import { parseItem, MAX_IMAGE } from '@/lib/bulk-import'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

export const runtime = 'nodejs'
export const maxDuration = 60
const reply = (message: string, status: number) => NextResponse.json({message}, {status})
export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin) return reply('Invalid origin',403)
  const session = await getPayloadAdmin()
  if (!session || !['admin','manager'].includes(session.user.role ?? 'admin')) return reply('Admin or manager access required',403)
  if (!process.env.S3_BUCKET || !process.env.S3_ENDPOINT || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) return reply('Persistent media storage is not configured',503)
  const length = Number(request.headers.get('content-length'))
  if (length > 3500000) return reply('Upload too large',413)
  let item
  let buffers: Buffer[]
  try {
    const form = await request.formData()
    item = parseItem(JSON.parse(String(form.get('product'))))
    buffers = await Promise.all(['productImage','modelImage'].map(async key => {
      const file = form.get(key)
      if (!(file instanceof File) || !file.size || file.size > MAX_IMAGE) throw new Error('Each image must be at most 1.5 MB')
      const original = Buffer.from(await file.arrayBuffer())
      const image = sharp(original,{limitInputPixels:20000000,failOn:'error'})
      const meta = await image.metadata()
      if (!['jpeg','png','webp'].includes(meta.format ?? '') || (meta.pages ?? 1) !== 1) throw new Error('Only still JPEG, PNG or WebP images accepted')
      if ((meta.width ?? 0)<300 || (meta.height ?? 0)<300) throw new Error('Images must be at least 300 x 300 pixels')
      return image.rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true}).flatten({background:'#eeeeee'}).jpeg({quality:88}).toBuffer()
    }))
    if (buffers[0].equals(buffers[1])) throw new Error('Product and model images must be different')
  } catch (e) {
    return reply(e instanceof Error && e.message.length<180 ? e.message : 'Invalid product or images',400)
  }
  const {payload,user} = session
  const access = {overrideAccess:false,user,depth:0} as const
  try {
    const existing = await payload.find({collection:'products',...access,limit:1,where:{or:[{sku:{equals:item.sku}},{slug:{equals:item.slug}}]}})
    if (existing.totalDocs) return reply('SKU or slug already exists; no changes made',409)
    const categories = await payload.find({collection:'categories',...access,limit:1,where:{and:[{slug:{equals:item.category}},{active:{equals:true}}]}})
    const category = categories.docs[0]
    if (!category) return reply('Active category not found',400)
    const upload = (data:Buffer,kind:string) => payload.create({collection:'media',...access,data:{alt:item.name+' - '+kind},file:{data,name:item.slug+'-'+kind+'-'+randomUUID()+'.jpg',mimetype:'image/jpeg',size:data.length}})
    const studio = await upload(buffers[0],'studio')
    const model = await upload(buffers[1],'model')
    const product = await payload.create({collection:'products',...access,data:{
      name:item.name,slug:item.slug,sku:item.sku,category:category.id,description:item.description,price:item.price,
      image:studio.id,productOnlyImage:studio.id,modelImage:model.id,availability:'archived',featured:false,newArrival:false,popularity:0,
      variants:item.sizes.map(size=>({size,color:item.color,colorHex:item.colorHex,onlineStock:0,storeStock:0}))
    }})
    return NextResponse.json({id:product.id,message:'Imported as archived; stock remains zero'},{status:201})
  } catch {
    return reply('Import failed. Check admin catalog and media before retrying; uploaded media may remain. Existing products are not overwritten.',500)
  }
}
