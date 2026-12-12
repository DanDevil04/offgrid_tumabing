import Link from 'next/link'
import { AdminPage, AdminStat } from '@/components/admin-page'
import { SalesInsights } from '@/components/sales-insights'
import { requirePayloadAdmin } from '@/lib/admin-auth'
import { isDemoOrder } from '@/lib/sales-analytics'
import { money,count,type ReportQuery } from '@/lib/reporting'

export default async function AdminDashboardPage({searchParams}:{searchParams:Promise<ReportQuery>}){
  const query=await searchParams
  const session=await requirePayloadAdmin()
  const [products,orders,customers,categories]=await Promise.all([
    session.payload.find({collection:'products',overrideAccess:false,user:session.user,pagination:false,depth:0}),
    session.payload.find({collection:'orders',overrideAccess:false,user:session.user,pagination:false,sort:'-createdAt',depth:0}),
    session.payload.count({collection:'users',overrideAccess:false,user:session.user}),
    session.payload.find({collection:'categories',overrideAccess:false,user:session.user,pagination:false,depth:0}),
  ])
  const current=orders.docs.filter(o=>!isDemoOrder(o))
  const active=products.docs.filter(p=>p.availability!=='archived')
  const low=active.filter(p=>(p.variants??[]).some(v=>v.onlineStock+v.storeStock<5))
  const stock=active.flatMap(p=>p.variants??[]).reduce((a,v)=>({online:a.online+v.onlineStock,store:a.store+v.storeStock}),{online:0,store:0})
  const pending=current.filter(o=>o.status!=='cancelled'&&o.paymentStatus==='for-verification'&&Boolean(o.paymentReference&&o.paymentProofUpload)).length
  const cod=current.filter(o=>o.status!=='cancelled'&&o.paymentMethod==='cod'&&(o.codStatus==='pending-dispatch'||o.codStatus==='out-for-delivery')).length
  return <AdminPage active="Overview" eyebrow="Operations intelligence" title="Business overview." description="Sales, inventory and store operations in one workspace." action={{label:'New POS sale',href:'/pos'}}>
    <SalesInsights orders={orders.docs} query={query} catalog={products.docs} categories={categories.docs} path="/admin-dashboard"/>
    <h2 className="mb-3 mt-6 text-lg font-black uppercase">Operations at a glance</h2>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <AdminStat label="Low-stock products" value={count(low.length)} note="Any variant below 5 combined units"/>
      <AdminStat label="Payment queue" value={count(pending)} note="Awaiting verification"/>
      <AdminStat label="Open COD" value={count(cod)} note="Awaiting dispatch or collection"/>
      <AdminStat label="Registered customers" value={count(customers.totalDocs)} note="Current customer accounts"/>
    </div>
    <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_2fr]">
      <section className="og-panel bg-white p-5"><h2 className="og-bi-title">Inventory pulse</h2><div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-xs text-black/65">Online units</p><p className="text-2xl font-black">{count(stock.online)}</p></div><div><p className="text-xs text-black/65">Store units</p><p className="text-2xl font-black">{count(stock.store)}</p></div></div><div className="mt-4 border-t border-black/10 pt-3">{low.slice(0,5).map(p=><p key={p.id} className="border-b border-black/10 py-2 text-xs font-semibold">{p.name}</p>)}{!low.length&&<p className="text-xs text-black/65">No products below the combined stock threshold.</p>}</div><Link href="/admin-inventory" className="mt-4 block border border-black/20 px-3 py-2 text-center text-xs font-bold">Manage inventory</Link></section>
      <section className="og-panel min-w-0 bg-white p-5"><div className="flex justify-between gap-3"><div><h2 className="og-bi-title">Recent transactions</h2><p className="mt-1 text-xs text-black/65">Latest actual orders · independent of report filters</p></div><Link href="/admin-transactions" className="text-xs font-bold">View all</Link></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead><tr><th className="p-2">Order</th><th className="p-2">Customer</th><th className="p-2">Channel</th><th className="p-2">Payment</th><th className="p-2 text-right">Total</th></tr></thead><tbody>{current.slice(0,6).map(o=><tr key={o.id} className="border-b border-black/10"><td className="p-2 font-bold">{o.orderNumber}</td><td className="p-2">{o.customerName}</td><td className="p-2">{o.channel==='online'?'Online':'Physical store'}</td><td className="p-2"><span className="og-status">{o.paymentStatus??'pending'}</span></td><td className="p-2 text-right font-bold">{money(o.total)}</td></tr>)}</tbody></table>{!current.length&&<p className="py-8 text-center text-xs">No actual orders yet.</p>}</div></section>
    </div>
  </AdminPage>
}
