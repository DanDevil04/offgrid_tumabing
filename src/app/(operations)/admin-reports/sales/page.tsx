import { AdminPage } from '@/components/admin-page'
import { SalesInsights } from '@/components/sales-insights'
import { requirePayloadAdmin } from '@/lib/admin-auth'
import type { ReportQuery } from '@/lib/reporting'

export default async function SalesReportsPage({searchParams}:{searchParams:Promise<ReportQuery>}) {
  const query=await searchParams
  const session=await requirePayloadAdmin(['admin','manager'])
  const orders=await session.payload.find({collection:'orders',overrideAccess:false,user:session.user,pagination:false,sort:'-createdAt',depth:0})
  return <AdminPage active="Sales Reports" eyebrow="Performance analytics" title="Sales reports" description="Analyze sales, product performance and payment methods across both stores." action={{label:'View transactions',href:'/admin-transactions'}}><SalesInsights orders={orders.docs} query={query} path="/admin-reports/sales"/></AdminPage>
}
