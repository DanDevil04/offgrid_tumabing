import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { getPayloadAdmin } from '@/lib/admin-auth'
import { parseItem } from '@/lib/catalog-import'
export const runtime='nodejs'
export const maxDuration=60
export async function POST(request:Request) {
  const origin=request.headers.get('origin')
  if(!origin||origin!==new URL(request.url).origin) return Response.json({error:'Invalid origin'},{status:403})
  const session=await getPayloadAdmin()
  const role=(session?.user as {role?:string}|undefined)?.role??'admin'
  if(!session||!['admin','manager'].includes(role))return Response.json({error:'Admin or manager required'},{status:403})
  if(!process.env.S3_BUCKET||!process.env.S3_ENDPOINT||!process.env.S3_ACCESS_KEY_ID||!process.env.S3_SECRET_ACCESS_KEY)return Response.json({error:'Persistent media storage is not configured'},{status:503})
  let item:ReturnType<typeof parseItem>, studio:Buffer, model:Buffer
  try {
    const form=await request.formData()
    const raw=form.get('product')
    if(typeof raw!=='string'||raw.length>12000)throw Error('Invalid manifest')
    item=parseItem(JSON.parse(raw))
    async function image(key:string){
      const f=form.get(key)
      if(!(f instanceof File)||f.size<1||f.size>1800000)throw Error('Image exceeds limit')
      const b=Buffer.from(await f.arrayBuffer())
      const source=sharp(b,{limitInputPixels:24000000,failOn:'error'})
      const info=await source.metadata()
      if(!info.format||!['jpeg','png','webp'].includes(info.format)||(info.pages??1)>1)throw Error('Unsupported image')
      return source.rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true}).flatten({background:'#f5f5f5'}).jpeg({quality:88}).toBuffer()
    }
    studio=await image('studio');model=await image('model')
    if(studio.equals(model))throw Error('Photos must be different')
  }catch{return Response.json({error:'Invalid product data or image files'},{status:400})}
  const {payload,user}=session
  const access={overrideAccess:false,user}
  try {
    const duplicate=await payload.find({collection:'products',...access,limit:1,depth:0,where:{or:[{sku:{equals:item.sku}},{slug:{equals:item.slug}}]}})
    if(duplicate.totalDocs)return Response.json({status:'skipped',message:'SKU or slug already exists'})
    const cats=await payload.find({collection:'categories',...access,limit:2,depth:0,where:{and:[{slug:{equals:item.categorySlug}},{active:{equals:true}}]}})
    if(cats.totalDocs!==1)return Response.json({error:'Active category not found'},{status:400})
    const id=randomUUID()
    async function upload(data:Buffer,kind:string){
      return payload.create({collection:'media',...access,data:{alt:item.name+' — '+kind},file:{data,mimetype:'image/jpeg',name:id+'-'+kind+'.jpg',size:data.length}})
    }
    const a=await upload(studio,'studio'),b=await upload(model,'model')
    const product=await payload.create({collection:'products',...access,data:{name:item.name,slug:item.slug,sku:item.sku,category:cats.docs[0].id,description:item.description,price:item.price,image:a.id,productOnlyImage:a.id,modelImage:b.id,availability:'archived',featured:false,newArrival:true,popularity:0,variants:item.sizes.map(size=>({size,color:item.color,colorHex:item.colorHex,onlineStock:0,storeStock:0}))}})
    return Response.json({status:'imported',id:product.id})
  }catch{return Response.json({error:'Import failed. Check storage and catalog; any already uploaded media may remain. Existing products were not overwritten.'},{status:500})}
}
