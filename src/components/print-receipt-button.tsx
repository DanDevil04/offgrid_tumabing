'use client'

export function PrintReceiptButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="mx-auto mt-5 block w-full max-w-md border border-black bg-white py-3 text-[10px] font-bold uppercase tracking-[.2em] print:hidden"
    >
      Print receipt
    </button>
  )
}
