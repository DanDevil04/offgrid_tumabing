import type { Order, Product, Category } from '@/payload-types'
import { getSalesDate, isDemoOrder, isRevenueOrder } from '@/lib/sales-analytics'

export type ReportQuery = { range?: string | string[]; source?: string | string[]; from?: string | string[]; to?: string | string[]; year?: string | string[] }
export const ranges = [['all','All time'],['today','Today'],['7d','Last 7 days'],['30d','Last 30 days'],['month','This month'],['quarter','This quarter'],['year','This year'],['custom','Custom dates']] as const
const first = (v?: string | string[]) => Array.isArray(v) ? v[0] : v
const DAY = 86400000
const PH = 8 * 3600000
const iso = (t: number) => new Date(t).toISOString().slice(0,10)
const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && iso(Date.parse(s)) === s
export const money = (n: number) => new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',minimumFractionDigits:0,maximumFractionDigits:2}).format(n)
export const count = (n: number) => n.toLocaleString('en-PH')
export function buildReport(orders: Order[], q: ReportQuery, now = Date.now(), catalog: Product[] = [], categories: Category[] = []) {
  const today = iso(now + PH), midnight = Date.parse(today), d = new Date(midnight)
  const requested = first(q.range), oldYear = first(q.year)
  const range = ranges.some(([key]) => key === requested) ? requested! : oldYear && /^\d{4}$/.test(oldYear) ? 'custom' : 'all'
  const src = first(q.source)
  const source = src === 'live' || src === 'historical' ? src : 'all'
  let from = '', to = today, error = ''
  if (range === 'today') from = today
  if (range === '7d') from = iso(midnight - 6*DAY)
  if (range === '30d') from = iso(midnight - 29*DAY)
  if (range === 'month') from = iso(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1))
  if (range === 'quarter') from = iso(Date.UTC(d.getUTCFullYear(),Math.floor(d.getUTCMonth()/3)*3,1))
  if (range === 'year') from = iso(Date.UTC(d.getUTCFullYear(),0,1))
  if (range === 'custom') {
    from = first(q.from) ?? (oldYear ? oldYear+'-01-01' : '')
    to = first(q.to) ?? (oldYear ? oldYear+'-12-31' : '')
    if (!valid(from) || !valid(to) || from > to) error = 'Enter a valid start and end date.'
  }
  const seen = new Set<string>()
  const eligible = orders.flatMap(order => {
    const time = getSalesDate(order).getTime()
    if (!isRevenueOrder(order) || !Number.isFinite(time) || time > now || seen.has(order.orderNumber)) return []
    if (!isDemoOrder(order) && order.paymentMethod === 'cod' && order.codStatus !== 'collected') return []
    if (source === 'live' && isDemoOrder(order) || source === 'historical' && !isDemoOrder(order)) return []
    seen.add(order.orderNumber)
    return [{order, date:iso(time+PH)}]
  })
  const rows = error ? [] : eligible.filter(r => (!from || r.date >= from) && r.date <= to)
  const total = rows.reduce((s,r)=>s+r.order.total,0)
  const collected = rows.filter(r=>!isDemoOrder(r.order)).reduce((s,r)=>s+r.order.total,0)
  const online = rows.filter(r=>r.order.channel==='online').reduce((s,r)=>s+r.order.total,0)
  const start = from || rows.map(r=>r.date).sort()[0] || today
  const end = to < today ? to : today
  const span = (Date.parse(end)-Date.parse(start))/DAY
  const granularity = span <= 31 ? 10 : span <= 730 ? 7 : 4
  const buckets = new Map<string,{period:string;online:number;store:number}>()
  if (!error && start<=end) {
    let cursor=Date.parse(start)
    for(let i=0;cursor<=Date.parse(end)&&i<400;i++){
      const period=iso(cursor).slice(0,granularity)
      buckets.set(period,{period,online:0,store:0})
      const dt=new Date(cursor)
      cursor=granularity===10?cursor+DAY:granularity===7?Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+1,1):Date.UTC(dt.getUTCFullYear()+1,0,1)
    }
  }
  const catalogById = new Map(catalog.map(p => [String(p.id), p]))
  const categoryById = new Map(categories.map(c => [String(c.id), c.name]))
  const categorySales = new Map<string, { name: string; revenue: number; units: number }>()
  const buyers = new Set<string>()
  const monthly = new Map<string, number>()
  let units=0
  const products=new Map<string,{name:string;quantity:number;revenue:number}>()
  const payments=new Map<string,number>()
  for(const {order,date} of rows){
    const period=date.slice(0,granularity)
    const month = date.slice(0,7)
    monthly.set(month, (monthly.get(month) ?? 0) + order.total)
    if (order.customer != null) buyers.add(String(typeof order.customer === 'object' ? order.customer.id : order.customer))
    const b=buckets.get(period)??{period,online:0,store:0}
    if(order.channel==='online') b.online+=order.total; else b.store+=order.total
    buckets.set(period,b)
    payments.set(order.paymentMethod,(payments.get(order.paymentMethod)??0)+order.total)
    for(const item of order.items){
      const key=String(typeof item.product==='object'&&item.product?item.product.id:item.product)
      const p=products.get(key)??{name:item.name,quantity:0,revenue:0}
      p.quantity+=item.quantity;p.revenue+=item.quantity*item.unitPrice;units+=item.quantity;products.set(key,p)
      const category = catalogById.get(key)?.category
      const categoryName = (typeof category === 'object' && category ? category.name : categoryById.get(String(category))) ?? 'Unclassified / unavailable'
      const c = categorySales.get(categoryName) ?? { name: categoryName, revenue: 0, units: 0 }
      c.revenue += item.quantity * item.unitPrice; c.units += item.quantity; categorySales.set(categoryName,c)
    }
  }
  let growth:number|null=null
  if(!error&&from&&from<=end){
    const length=Date.parse(end)-Date.parse(from)+DAY
    const priorStart=iso(Date.parse(from)-length)
    const prior=eligible.filter(r=>r.date>=priorStart&&r.date<from).reduce((s,r)=>s+r.order.total,0)
    if(prior>0)growth=(total-prior)/prior*100
  }
  const monthlyChart = [...monthly.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([period,revenue])=>({period,revenue}))
  return {monthlyChart,categorySales:[...categorySales.values()].sort((a,b)=>b.revenue-a.revenue),buyers:buyers.size,range,source,from,to,error,total,collected,historical:total-collected,online,store:total-online,orders:rows.length,average:rows.length?total/rows.length:0,units,growth,chart:[...buckets.values()].sort((a,b)=>a.period.localeCompare(b.period)),products:[...products.values()].sort((a,b)=>b.revenue-a.revenue||b.quantity-a.quantity).slice(0,10),payments:[...payments.entries()].sort((a,b)=>b[1]-a[1])}
}
