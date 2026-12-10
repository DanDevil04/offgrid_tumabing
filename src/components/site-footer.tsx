import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="bg-[#111] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 md:grid-cols-[1.5fr_1fr_1fr_1.2fr] md:px-8">
        <div>
          <div className="text-3xl font-black tracking-[-.08em]">OFFGRID</div>
          <p className="mt-5 max-w-xs text-sm leading-6 text-white/55">
            Independent Philippine streetwear made for the people who choose their own route.
          </p>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[.2em]">Shop</h3>
          <div className="mt-5 grid gap-3 text-sm text-white/60">
            <Link href="/shop">All products</Link>
            <Link href="/shop?sort=newest">New arrivals</Link>
            <Link href="/shop?category=accessories">Accessories</Link>
          </div>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[.2em]">Info</h3>
          <div className="mt-5 grid gap-3 text-sm text-white/60">
            <Link href="/profile">My profile</Link>
            <Link href="/orders">My orders</Link>
            <Link href="/track-order">Track order</Link>
            <Link href="/about">About OFFGRID</Link>
            <Link href="/contact">Contact us</Link>
            <Link href="/admin/login?redirect=/admin-dashboard">Admin portal</Link>
          </div>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[.2em]">Stay in the loop</h3>
          <p className="mt-5 text-sm text-white/55">Drops, pop-ups and no filler.</p>
          <form className="mt-4 flex border-b border-white/30">
            <input
              aria-label="Email address"
              type="email"
              required
              placeholder="EMAIL ADDRESS"
              className="min-w-0 flex-1 bg-transparent py-3 text-xs outline-none placeholder:text-white/35"
            />
            <button className="text-xs font-bold">JOIN</button>
          </form>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 border-t border-white/10 px-5 py-6 text-[10px] uppercase tracking-widest text-white/35 md:flex-row md:justify-between md:px-8">
        <span>© 2026 OFFGRID Clothing Co.</span>
        <span>Manila, Philippines · Instagram · TikTok</span>
      </div>
    </footer>
  )
}
