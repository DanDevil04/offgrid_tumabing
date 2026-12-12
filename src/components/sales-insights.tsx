import Link from 'next/link'
import type { Order, Product, Category } from '@/payload-types'
import { buildReport, money, count, ranges, type ReportQuery } from '@/lib/reporting'
import { ReportAreaChart } from '@/components/report-area-chart'
import { AdminGlyph } from '@/components/admin-glyph'

const compact=(n:number)=>'₱'+new Intl.NumberFormat('en-PH',{notation:'compact',maximumFractionDigits:1}).format(n)
const names:Record<string,string>={cash:'Cash (POS)',gcash:'GCash',maya:'Maya',cod:'Cash on delivery',card:'Card'}
export function SalesInsights({orders,query,path,catalog=[],categories=[]}:{orders:Order[];query:ReportQuery;path:string;catalog?:Product[];categories?:Category[]}){
  const r=buildReport(orders,query,Date.now(),catalog,categories)
  const share=(n:number)=>r.total?n/r.total*100:0
  const growth=r.growth===null?'N/A':(r.growth>=0?'+':'')+r.growth.toFixed(1)+'%'
  const maxProduct=Math.max(1,...r.products.map(p=>p.revenue))
  const maxMonth=Math.max(1,...r.monthlyChart.map(p=>p.revenue))
  const categoryTotal=r.categorySales.reduce((s,c)=>s+c.revenue,0)
  const kpis=[
    ['Recorded revenue',money(r.total),'Includes shipping','Transactions'],
    ['Paid-status orders',count(r.orders),'Eligible records','Orders'],
    ['Average order value',money(r.average),'Revenue per order','Point of Sale'],
    ['Units sold',count(r.units),'Both channels','Inventory'],
    ['Revenue growth',growth,r.growth===null?'No comparable baseline':'Prior equal period','Sales Reports'],
    ['Identified buyers',count(r.buyers),'Distinct linked customer accounts','Customers'],
  ]
  return <div className="og-report space-y-4">
    <section className="og-panel bg-white p-4">
      <div className="flex flex-wrap gap-2" aria-label="Reporting period">{ranges.filter(([key])=>key!=='custom').map(([key,label])=><Link key={key} href={path+'?'+new URLSearchParams({range:key,source:r.source}).toString()} aria-current={r.range===key?'page':undefined} className={'og-period '+(r.range===key?'og-period-active':'')}>{label}</Link>)}</div>
      <form action={path} className="mt-3 flex flex-wrap items-end gap-3">
        <label className="og-filter">Period<select name="range" defaultValue={r.range}>{ranges.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className="og-filter">Data source<select name="source" defaultValue={r.source}><option value="all">All recorded sales</option><option value="live">Collected payments</option><option value="historical">Historical scenario</option></select></label>
        <label className="og-filter">Custom start<input type="date" name="from" defaultValue={r.from}/></label>
        <label className="og-filter">Custom end<input type="date" name="to" defaultValue={r.to}/></label>
        <button className="bg-black px-4 py-2.5 text-xs font-bold text-white" type="submit">Apply</button>
        <Link href={path} className="border border-black/20 px-4 py-2.5 text-xs font-bold">Reset</Link>
      </form>
      <p className="mt-3 text-xs text-zinc-600">Philippine time · {r.from||'Earliest record'} — {r.to}. Historical scenario records are simulated, not collected payments.</p>
      {r.error&&<p role="alert" className="mt-2 text-sm font-semibold text-red-700">{r.error}</p>}
    </section>
    <div className="og-bi-kpis">{kpis.map(([label,value,note,icon])=><section key={label} className="og-panel og-bi-kpi bg-white p-3.5"><div className="flex items-start justify-between gap-2"><span className="og-bi-label">{label}</span><span className="og-kpi-icon"><AdminGlyph name={icon}/></span></div><p className="mt-3 break-words text-xl font-extrabold tabular-nums tracking-tight">{value}</p><p className="mt-1 text-xs text-zinc-600">{note}</p></section>)}</div>
    <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
      <section className="og-panel min-w-0 bg-white p-5"><h2 className="og-bi-title">Sales revenue</h2><p className="mt-1 text-xs text-zinc-600">Recorded revenue · both channels</p><div className="mt-2"><ReportAreaChart points={r.chart}/></div>
        <div className="mt-3 grid gap-3 border-t border-zinc-200 pt-3 sm:grid-cols-2"><div><p className="text-xs text-zinc-600">Collected payments</p><p className="text-xl font-black">{money(r.collected)}</p></div><div><p className="text-xs text-zinc-600">Historical scenario revenue</p><p className="text-xl font-black">{money(r.historical)}</p></div></div></section>
      <section className="og-panel min-w-0 bg-white p-5"><div className="flex items-center justify-between gap-2"><h2 className="og-bi-title">Top-selling products</h2><Link href="/admin-products" className="text-xs font-semibold">View all</Link></div><p className="mt-1 text-xs text-zinc-600">Ranked by merchandise revenue</p><div className="mt-4 space-y-3">{r.products.slice(0,6).map((p,i)=><div key={i} title={p.name+': '+money(p.revenue)+' · '+count(p.quantity)+' units'}><div className="flex justify-between gap-2 text-xs"><span className="min-w-0 truncate font-medium">{p.name}</span><strong>{compact(p.revenue)}</strong></div><div className="mt-1 h-5 overflow-hidden rounded bg-zinc-100"><div className="h-full rounded bg-zinc-800" style={{width:p.revenue/maxProduct*100+'%'}}/></div><p className="mt-0.5 text-[11px] text-zinc-600">{count(p.quantity)} units</p></div>)}{!r.products.length&&<p className="text-xs text-zinc-600">No eligible products.</p>}</div></section>
    </div>
    <div className="grid gap-4 xl:grid-cols-[1fr_2fr]">
      <section className="og-panel bg-white p-5"><h2 className="og-bi-title">Online vs. physical store</h2><div className="og-donut mx-auto my-5" role="img" aria-label={'Online '+share(r.online).toFixed(1)+'%, physical store '+share(r.store).toFixed(1)+'%'} style={{background:r.total?'conic-gradient(#18181b 0 '+share(r.online)+'%, #a1a1aa '+share(r.online)+'% 100%)':'#e4e4e7'}}><div><strong>{count(r.orders)}</strong><span>Orders</span></div></div>{[{label:'Online store',value:r.online},{label:'Physical store',value:r.store}].map(x=><div key={x.label} className="mt-3 flex justify-between gap-2 text-xs"><span>{x.label} · {share(x.value).toFixed(1)}%</span><strong>{money(x.value)}</strong></div>)}</section>
      <section className="og-panel min-w-0 bg-white p-5"><h2 className="og-bi-title">Monthly revenue trends</h2><p className="mt-1 text-xs text-zinc-600">Months with eligible sales in selected period</p>{r.monthlyChart.length?<div className="mt-5 overflow-x-auto"><div className="og-chart-grid flex h-44 items-end gap-2 px-2" style={{minWidth:Math.max(220,r.monthlyChart.length*48)}}>{r.monthlyChart.map(p=><div key={p.period} className="flex h-full flex-1 items-end justify-center"><div tabIndex={0} aria-label={p.period+': '+money(p.revenue)} title={p.period+': '+money(p.revenue)} className="og-chart-bar w-3/4 bg-zinc-700" style={{height:p.revenue/maxMonth*100+'%'}}/></div>)}</div><div className="flex gap-2 px-2 pt-2" style={{minWidth:Math.max(220,r.monthlyChart.length*48)}}>{r.monthlyChart.map(p=><span key={p.period} className="flex-1 text-center text-[11px] text-zinc-600">{p.period}</span>)}</div></div>:<p className="py-12 text-center text-xs text-zinc-600">No eligible sales.</p>}</section>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <section className="og-panel bg-white p-5"><h2 className="og-bi-title">Category performance</h2><p className="mt-1 text-xs text-zinc-600">Merchandise revenue · current catalog categories</p>{r.categorySales.map(c=><div key={c.name} className="mt-3"><div className="flex justify-between gap-2 text-xs"><span>{c.name} · {count(c.units)} units</span><strong>{money(c.revenue)}</strong></div><div className="mt-1.5 h-2 rounded-full bg-zinc-100"><div className="h-full rounded-full bg-zinc-800" style={{width:(categoryTotal?c.revenue/categoryTotal*100:0)+'%'}}/></div></div>)}{!r.categorySales.length&&<p className="mt-4 text-xs text-zinc-600">No eligible sales.</p>}</section>
      <section className="og-panel bg-white p-5"><h2 className="og-bi-title">Payment methods</h2>{r.payments.map(([method,value])=><div key={method} className="mt-3"><div className="flex justify-between text-xs"><span>{names[method]??method}</span><strong>{money(value)} · {share(value).toFixed(1)}%</strong></div><div className="mt-1.5 h-2 rounded-full bg-zinc-100"><div className="h-full rounded-full bg-zinc-800" style={{width:share(value)+'%'}}/></div></div>)}{!r.payments.length&&<p className="mt-4 text-xs text-zinc-600">No eligible payments.</p>}</section>
    </div>
  </div>
}
