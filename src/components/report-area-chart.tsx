'use client'

import { useState } from 'react'

const currency = (n:number) => new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:2}).format(n)
const compact = (n:number) => '₱'+new Intl.NumberFormat('en-PH',{notation:'compact',maximumFractionDigits:1}).format(n)

export function ReportAreaChart({points}:{points:{period:string;online:number;store:number}[]}) {
  const [active,setActive]=useState<number|null>(null)
  if (!points.length) return <p className="py-12 text-center text-sm text-zinc-500">No eligible sales in this period.</p>
  const width=720,height=250,left=64,right=28,top=18,bottom=36
  const plotWidth=width-left-right,baseline=height-bottom,plotHeight=baseline-top
  const max=Math.max(1,...points.map(p=>p.online+p.store))*1.12
  const coords=points.map((p,i)=>({x:left+(points.length===1?plotWidth/2:i/(points.length-1)*plotWidth),y:baseline-(p.online+p.store)/max*plotHeight,...p}))
  const line=coords.map((p,i)=>(i?'L':'M')+p.x+','+p.y).join(' ')
  const area=line+' L'+coords[coords.length-1].x+','+baseline+' L'+coords[0].x+','+baseline+' Z'
  const step=Math.max(1,Math.ceil(coords.length/8))
  const selected=active!==null?coords[active]:undefined
  return <div className="min-w-0">
    <div className="mb-2 flex min-h-9 flex-wrap items-center justify-between gap-2 text-xs text-zinc-600"><span>{selected?selected.period:'Hover or focus a chart point'}</span>{selected&&<strong className="text-zinc-950" aria-live="polite">{currency(selected.online+selected.store)} · Online {currency(selected.online)} · POS {currency(selected.store)}</strong>}</div>
    <svg viewBox={'0 0 '+width+' '+height} className="block w-full" role="group" aria-label="Recorded sales revenue area chart">
      {[0,1,2,3,4].map(i=>{const y=baseline-i/4*plotHeight;return <g key={i}><line x1={left} y1={y} x2={width-right} y2={y} stroke="#e4e4e7" strokeDasharray={i?'3 3':undefined}/><text x={left-9} y={y+4} textAnchor="end" fontSize="12" fill="#52525b">{compact(max*i/4)}</text></g>})}
      <path d={area} fill="#18181b" fillOpacity=".13"/>
      <path d={line} fill="none" stroke="#18181b" strokeWidth="2.2" strokeLinejoin="round"/>
      {coords.map((p,i)=><g key={p.period}>
        {(i%step===0||i===coords.length-1)&&<text x={p.x} y={height-8} fontSize="11" fill="#52525b" textAnchor={i===0?'start':i===coords.length-1?'end':'middle'}>{p.period}</text>}
        <circle cx={p.x} cy={p.y} r={active===i||coords.length===1?4:2} fill="#18181b"/>
        <rect tabIndex={0} role="img" aria-label={p.period+': '+currency(p.online+p.store)} x={Math.max(left,p.x-plotWidth/Math.max(2,coords.length-1)/2)} y={top} width={Math.min(width-right-Math.max(left,p.x-plotWidth/Math.max(2,coords.length-1)/2),plotWidth/Math.max(1,coords.length-1))} height={plotHeight} fill="transparent" onMouseEnter={()=>setActive(i)} onMouseLeave={()=>setActive(null)} onFocus={()=>setActive(i)} onBlur={()=>setActive(null)}><title>{p.period}: {currency(p.online+p.store)}</title></rect>
      </g>)}
    </svg>
  </div>
}
