'use client'

import Link from 'next/link'
import { Icon } from '@/components/icons'
import { ProductImage } from '@/components/product-image'
import { useStore } from '@/components/store-provider'
import { imageAlt, imageUrl, primaryProductImage } from '@/lib/store-types'

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity } = useStore()
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  if (!cart.length)
    return (
      <main className="mx-auto grid min-h-[65vh] max-w-[1440px] place-items-center px-5 text-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">Your bag</p>
          <h1 className="mt-4 text-5xl font-black uppercase tracking-[-.06em]">
            Nothing here yet.
          </h1>
          <p className="mt-4 text-sm text-black/50">Your next daily uniform is waiting.</p>
          <Link
            href="/shop"
            className="mt-8 inline-block bg-black px-8 py-4 text-xs font-bold uppercase tracking-widest text-white"
          >
            Explore the shop
          </Link>
        </div>
      </main>
    )
  return (
    <main className="mx-auto max-w-[1280px] px-5 py-12 md:px-8 md:py-16">
      <div className="border-b border-black pb-7">
        <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
          Shopping bag / {cart.length} styles
        </p>
        <h1 className="mt-3 text-5xl font-black uppercase tracking-[-.06em] md:text-7xl">
          Your bag
        </h1>
      </div>
      <div className="grid gap-12 pt-9 lg:grid-cols-[1fr_380px]">
        <section>
          {cart.map((item, index) => (
            <article
              key={`${item.product.id}-${item.size}-${item.color}`}
              className="grid grid-cols-[105px_1fr] gap-5 border-b border-black/10 py-6 first:pt-0 sm:grid-cols-[150px_1fr]"
            >
              <div className="relative aspect-[4/5] bg-[#e4e4df]">
                {imageUrl(primaryProductImage(item.product)) && (
                  <ProductImage
                    src={imageUrl(primaryProductImage(item.product))}
                    alt={imageAlt(primaryProductImage(item.product), item.product.name)}
                    variant="thumbnail"
                    sizes="150px"
                  />
                )}
              </div>
              <div className="flex min-w-0 flex-col">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link href={`/products/${item.product.slug}`} className="font-bold uppercase">
                      {item.product.name}
                    </Link>
                    <p className="mt-2 text-xs text-black/45">
                      {item.color} / {item.size}
                    </p>
                  </div>
                  <p className="text-sm font-bold">
                    ₱{(item.product.price * item.quantity).toLocaleString('en-PH')}
                  </p>
                </div>
                <div className="mt-auto flex items-end justify-between pt-5">
                  {(() => {
                    const matchedVariant = (item.product.variants ?? []).find(
                      (v) => v.size === item.size && v.color === item.color,
                    )
                    const maxQty = Math.min(10, matchedVariant?.onlineStock ?? 10)
                    return (
                      <div className="flex items-center gap-4 border border-black/15 px-3 py-2">
                        <button
                          type="button"
                          aria-label="Decrease"
                          disabled={item.quantity <= 1}
                          onClick={() => updateQuantity(index, item.quantity - 1)}
                          className="disabled:opacity-25"
                        >
                          <Icon name="minus" className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-xs">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase"
                          disabled={item.quantity >= maxQty}
                          onClick={() => updateQuantity(index, Math.min(maxQty, item.quantity + 1))}
                          className="disabled:opacity-25"
                        >
                          <Icon name="plus" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  })()}
                  <button
                    aria-label="Remove item"
                    onClick={() => removeFromCart(index)}
                    className="text-black/40 hover:text-black"
                  >
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
        <aside className="h-fit bg-[#ecece6] p-6 md:p-8">
          <h2 className="text-xl font-black uppercase">Order summary</h2>
          <div className="mt-7 space-y-4 border-b border-black/15 pb-6 text-sm">
            <div className="flex justify-between">
              <span className="text-black/50">Subtotal</span>
              <span>₱{subtotal.toLocaleString('en-PH')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/50">Shipping</span>
              <span>{subtotal >= 3000 ? 'Free' : '₱150'}</span>
            </div>
          </div>
          <div className="flex justify-between py-6 font-bold">
            <span>Total</span>
            <span>₱{(subtotal + (subtotal >= 3000 ? 0 : 150)).toLocaleString('en-PH')}</span>
          </div>
          <Link
            href="/checkout"
            className="block bg-black px-5 py-4 text-center text-xs font-bold uppercase tracking-widest text-white"
          >
            Proceed to checkout
          </Link>
          <Link
            href="/shop"
            className="mt-4 block text-center text-[10px] font-bold uppercase tracking-widest text-black/45"
          >
            Continue shopping
          </Link>
        </aside>
      </div>
    </main>
  )
}
