const paths:Record<string,string>={
  Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Products:'M3 3h9l9 9-9 9-9-9z M7 7h.01',
  Categories:'M4 6h16 M4 12h16 M4 18h10',
  Inventory:'M12 3l9 5v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8',
  Orders:'M2 3h3l3 13h11l3-9H6 M9 21h.01 M18 21h.01',
  'Point of Sale':'M3 3h18v14H3z M8 21h8 M12 17v4',
  Customers:'M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2 M10 11a4 4 0 100-8 4 4 0 000 8 M19 8v6 M16 11h6',
  Transactions:'M12 2v20 M17 6H9a3 3 0 000 6h6a3 3 0 010 6H7',
  'Payment Verification':'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z M9 12l2 2 4-4',
  'Sales Reports':'M3 18l6-7 4 4 8-10 M15 5h6v6',
  'Inventory Reports':'M5 20v-7 M12 20V4 M19 20V9',
  Staff:'M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2 M10 11a4 4 0 100-8 4 4 0 000 8 M19 8v6 M16 11h6',
  Settings:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2 2 M16.4 16.4l2 2 M18.4 5.6l-2 2 M7.6 16.4l-2 2 M12 8a4 4 0 100 8 4 4 0 000-8',
}
export function AdminGlyph({name}:{name:string}){return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d={paths[name]??paths.Overview}/></svg>}
