'use client'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body className="grid min-h-screen place-items-center bg-[#f7f7f3] px-5 text-center text-[#111]">
        <main className="max-w-lg">
          <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
            OFFGRID / System
          </p>
          <h1 className="mt-4 text-5xl font-black uppercase tracking-[-.06em]">
            Route interrupted.
          </h1>
          <p className="mt-5 text-sm leading-6 text-black/50">
            Something unexpected happened. Your bag is still saved in this browser.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-7 bg-black px-7 py-4 text-xs font-bold uppercase tracking-widest text-white"
          >
            Try again
          </button>
          {error.digest && <p className="mt-4 text-[9px] text-black/25">Ref: {error.digest}</p>}
        </main>
      </body>
    </html>
  )
}
