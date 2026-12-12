import Link from 'next/link'
import type { Order } from '@/payload-types'
import { AdminStat } from '@/components/admin-page'
import { buildReport, money, count, ranges, type ReportQuery } from '@/lib/reporting'

const compact=(n:number)=>'₱'+new Intl.NumberFormat('en-PH',{notation:'compact',maximumFractionDigits:1}).format(n)
export function SalesInsights({orders,query,path}:{orders:Order[];query:ReportQuery;path:string}){
  const r=buildReport(orders,query)
  const max=Math.ceil(Math.max(1,...r.chart.map(b=>b.online+b.store))/4)*4
  const share=(n:number)=>r.total?n/r.total*100:0
  return <div className="og-report space-y-4">
    <section className="og-panel bg-white p-4">
      <form action={path} className="flex flex-wrap items-end gap-3">
        <label className="og-filter">Period<select name="range" defaultValue={r.range}>{ranges.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className="og-filter">Data source<select name="source" defaultValue={r.source}><option value="all">All recorded sales</option><option value="live">Collected payments</option><option value="historical">Historical scenario</option></select></label>
        <label className="og-filter">Custom start<input type="date" name="from" defaultValue={r.from}/></label>
        <label className="og-filter">Custom end<input type="date" name="to" defaultValue={r.to}/></label>
        <button className="bg-black px-5 py-3 text-xs font-bold text-white" type="submit">Apply filters</button>
        <Link href={path} className="border border-black/20 px-4 py-3 text-xs font-bold">Reset</Link>
      </form>
      <p className="mt-3 text-xs text-black/65">Philippine time · order/reporting dates · choose Custom dates to use start and end. Historical scenario records are simulated, not collected payments.</p>
      {r.error&&<p role="alert" className="mt-2 text-sm font-semibold text-red-700">{r.error}</p>}
    </section>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <AdminStat label="Recorded sales revenue" value={money(r.total)} note={r.growth===null?'Selected records · includes shipping':(r.growth>=0?'+':'')+r.growth.toFixed(1)+'% vs previous equal period'}/>
      <AdminStat label="Paid-status orders" value={count(r.orders)} note="Eligible orders in selection"/>
      <AdminStat label="Average order value" value={money(r.average)} note="Revenue per eligible order"/>
      <AdminStat label="Units sold" value={count(r.units)} note="Across both sales channels"/>
    </div>
    <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
      <section className="og-panel min-w-0 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-black uppercase">Revenue performance</h2><p className="mt-1 text-xs text-black/65">{r.from||'Earliest record'} — {r.to}</p></div><div className="flex gap-3 text-xs"><span><i className="og-legend bg-black"/> Online</span><span><i className="og-legend bg-[#aaa9a3]"/> Physical store</span></div></div>
        {r.orders?<div className="mt-5 flex gap-3">
          <div className="flex h-48 flex-col justify-between text-right text-[10px] text-black/65">{[1,.75,.5,.25,0].map(n=><span key={n}>{compact(max*n)}</span>)}</div>
          <div className="min-w-0 flex-1 overflow-x-auto">
            <div className="og-chart-grid flex h-48 items-end gap-2 px-2" style={{minWidth:Math.max(230,r.chart.length*45)}}>
              {r.chart.map(b=><div key={b.period} className="flex h-full flex-1 items-end justify-center"><div tabIndex={0} aria-label={b.period+': Online '+money(b.online)+', Store '+money(b.store)} title={b.period+' · Online '+money(b.online)+' · Store '+money(b.store)} className="og-chart-bar flex w-3/4 max-w-14 flex-col overflow-hidden" style={{height:((b.online+b.store)/max*100)+'%'}}><div className="bg-[#aaa9a3]" style={{flex:b.store}}/><div className="bg-black" style={{flex:b.online}}/></div></div>)}
            </div>
            <div className="flex gap-2 px-2 pt-2" style={{minWidth:Math.max(230,r.chart.length*45)}}>{r.chart.map(b=><span key={b.period} className="flex-1 text-center text-[10px] text-black/65">{b.period}</span>)}</div>
          </div>
        </div>:<p className="py-12 text-center text-sm text-black/65">No eligible sales in this selection.</p>}
        <div className="mt-5 grid gap-3 border-t border-black/10 pt-4 sm:grid-cols-2"><div><p className="text-xs text-black/65">Collected payments</p><p className="text-xl font-black">{money(r.collected)}</p></div><div><p className="text-xs text-black/65">Historical scenario revenue</p><p className="text-xl font-black">{money(r.historical)}</p></div></div>
      </section>
      <section className="og-panel bg-white p-5">
        <h2 className="text-lg font-black uppercase">Sales by channel</h2>
        <div className="og-donut mx-auto my-5" role="img" aria-label={'Online '+share(r.online).toFixed(1)+'%, physical store '+share(r.store).toFixed(1)+'%'} style={{background:r.total?'conic-gradient(#111 0 '+share(r.online)+'%, #aaa9a3 '+share(r.online)+'% 100%)':'#e8e9e5'}}><div><strong>{count(r.orders)}</strong><span>Orders</span></div></div>
        {([{label:'Online store',value:r.online},{label:'Physical store',value:r.store}]).map(x=><div key={x.label} className="mt-3 flex justify-between gap-2 text-xs"><span>{x.label} · {share(x.value).toFixed(1)}%</span><strong>{money(x.value)}</strong></div>)}
      </section>
    </div>
    <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
      <section className="og-panel min-w-0 bg-white p-5"><h2 className="text-lg font-black uppercase">Top-selling products</h2><p className="mt-1 text-xs text-black/65">Ranked by units · merchandise revenue excludes shipping</p><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[320px] text-left text-xs"><thead><tr><th className="p-2">Product</th><th className="p-2 text-right">Units</th><th className="p-2 text-right">Revenue</th></tr></thead><tbody>{r.products.map((p,i)=><tr key={i} className="border-b border-black/10"><td className="p-2 font-semibold">{i+1}. {p.name}</td><td className="p-2 text-right">{count(p.quantity)}</td><td className="p-2 text-right font-bold">{money(p.revenue)}</td></tr>)}</tbody></table>{!r.products.length&&<p className="py-5 text-center text-xs">No eligible products.</p>}</div></section>
      <section className="og-panel bg-white p-5"><h2 className="text-lg font-black uppercase">Payment methods</h2>{r.payments.map(([method,value])=><div key={method} className="mt-4"><div className="flex justify-between text-xs"><span className="uppercase">{method}</span><strong>{money(value)}</strong></div><div className="mt-2 h-1.5 rounded-full bg-black/5"><div className="h-full rounded-full bg-black" style={{width:share(value)+'%'}}/></div></div>)}{!r.payments.length&&<p className="mt-4 text-xs">No eligible payments.</p>}</section>
    </div>
  </div>
}
