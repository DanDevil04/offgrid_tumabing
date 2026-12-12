import { AdminPage } from '@/components/admin-page'
import { SalesInsights } from '@/components/sales-insights'
import { requirePayloadAdmin } from '@/lib/admin-auth'
import type { ReportQuery } from '@/lib/reporting'

export default async function SalesReportsPage({searchParams}:{searchParams:Promise<ReportQuery>}) {
  const query=await searchParams
  const session=await requirePayloadAdmin(['admin','manager'])
  const [orders,products,categories]=await Promise.all([
    session.payload.find({collection:'orders',overrideAccess:false,user:session.user,pagination:false,sort:'-createdAt',depth:0}),
    session.payload.find({collection:'products',overrideAccess:false,user:session.user,pagination:false,depth:0}),
    session.payload.find({collection:'categories',overrideAccess:false,user:session.user,pagination:false,depth:0}),
  ])
  return <AdminPage active="Sales Reports" eyebrow="Performance analytics" title="Sales reports" description="Analyze sales, product performance and payment methods across both stores." action={{label:'View transactions',href:'/admin-transactions'}}><SalesInsights orders={orders.docs} query={query} catalog={products.docs} categories={categories.docs} path="/admin-reports/sales"/></AdminPage>
}
