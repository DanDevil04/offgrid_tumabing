'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { categoryName, type StoreProduct } from '@/lib/store-types'
import { useStore } from '@/components/store-provider'
import { Icon } from '@/components/icons'

export function ProductPurchase({ product }: { product: StoreProduct }) {
  const router = useRouter()
  const { addToCart } = useStore()
  const variants = product.variants ?? []
  const sizes = [...new Set(variants.map((variant) => variant.size))]
  const colors = [...new Set(variants.map((variant) => variant.color))]
  const [size, setSize] = useState(sizes[0] ?? '')
  const [color, setColor] = useState(colors[0] ?? '')
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [showSizeGuide, setShowSizeGuide] = useState(false)
  const variant = useMemo(
    () => variants.find((entry) => entry.size === size && entry.color === color),
    [variants, size, color],
  )
  const stock = variant?.onlineStock ?? 0
  const maxSelectable = Math.min(10, stock)

  const handleSelectColor = (nextColor: string) => {
    setColor(nextColor)
    const currentAvailable = variants.find(
      (entry) => entry.color === nextColor && entry.size === size && entry.onlineStock > 0,
    )
    const nextVariant =
      currentAvailable ??
      variants.find((entry) => entry.color === nextColor && entry.onlineStock > 0) ??
      variants.find((entry) => entry.color === nextColor)
    if (nextVariant) {
      setSize(nextVariant.size)
      setQuantity((q) => Math.max(1, Math.min(q, Math.min(10, nextVariant.onlineStock) || 1)))
    }
  }

  const handleSelectSize = (nextSize: string) => {
    setSize(nextSize)
    const nextVariant = variants.find(
      (entry) => entry.color === color && entry.size === nextSize,
    )
    if (nextVariant) {
      setQuantity((q) => Math.max(1, Math.min(q, Math.min(10, nextVariant.onlineStock) || 1)))
    }
  }

  const add = () => {
    if (!variant || stock < quantity) return
    addToCart({ product, size, color, quantity })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1800)
  }

  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[.24em] text-black/40">
        {categoryName(product.category)} / {product.sku}
      </p>
      <h1 className="mt-4 text-4xl font-black uppercase leading-none tracking-[-.05em] md:text-6xl">
        {product.name}
      </h1>
      <div className="mt-5 flex items-center gap-3">
        <span className="text-lg font-bold">₱{product.price.toLocaleString('en-PH')}</span>
        {product.compareAtPrice && (
          <span className="text-sm text-black/35 line-through">
            ₱{product.compareAtPrice.toLocaleString('en-PH')}
          </span>
        )}
      </div>
      <p className="mt-7 text-sm leading-7 text-black/60">{product.description}</p>
      <div className="mt-9 border-t border-black/10 pt-7">
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
          <span>Color</span>
          <span className="text-black/45">{color}</span>
        </div>
        <div className="mt-4 flex gap-3">
          {colors.map((value) => {
            const hex = product.variants.find((entry) => entry.color === value)?.colorHex ?? '#000'
            return (
              <button
                type="button"
                key={value}
                aria-label={value}
                title={value}
                onClick={() => handleSelectColor(value)}
                className={`h-8 w-8 rounded-full border-2 p-1 ${color === value ? 'border-black' : 'border-transparent'}`}
              >
                <span
                  className="block h-full w-full rounded-full border border-black/15"
                  style={{ backgroundColor: hex }}
                />
              </button>
            )
          })}
        </div>
      </div>
      <div className="mt-7">
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
          <span>Size</span>
          <button
            type="button"
            onClick={() => setShowSizeGuide((open) => !open)}
            className="border-b border-black/30 text-black/45 hover:text-black"
          >
            {showSizeGuide ? 'Hide size guide' : 'Size guide'}
          </button>
        </div>
        {showSizeGuide && (
          <div className="mt-3 border border-black/10 bg-[#ecece6] p-3 text-[11px] leading-5 text-black/70">
            <p className="font-bold uppercase tracking-wider text-black">OFFGRID Fit Reference</p>
            <p className="mt-1">
              S: Chest 40&quot; · M: Chest 42&quot; · L: Chest 44&quot; · XL: Chest 46&quot; · ONE
              SIZE: Adjustable fit.
            </p>
          </div>
        )}
        <div className="mt-4 grid grid-cols-5 gap-2">
          {sizes.map((value) => {
            const available = variants.some(
              (entry) => entry.size === value && entry.color === color && entry.onlineStock > 0,
            )
            return (
              <button
                type="button"
                key={value}
                disabled={!available}
                onClick={() => handleSelectSize(value)}
                className={`border py-3 text-xs font-bold ${size === value ? 'border-black bg-black text-white' : 'border-black/15'} disabled:cursor-not-allowed disabled:opacity-25`}
              >
                {value}
              </button>
            )
          })}
        </div>
      </div>
      <div className="mt-7 flex items-center justify-between border-y border-black/10 py-4">
        <span className="text-[10px] font-bold uppercase tracking-widest">Quantity</span>
        <div className="flex items-center gap-5">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={quantity <= 1}
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            className="disabled:opacity-25"
          >
            <Icon name="minus" className="h-4 w-4" />
          </button>
          <span className="text-sm">{quantity}</span>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={quantity >= maxSelectable}
            onClick={() => setQuantity(Math.min(maxSelectable, quantity + 1))}
            className="disabled:opacity-25"
          >
            <Icon name="plus" className="h-4 w-4" />
          </button>
        </div>
      </div>
      <p
        className={`mt-4 text-[10px] font-bold uppercase tracking-widest ${stock < 4 ? 'text-red-700' : 'text-black/45'}`}
      >
        {stock
          ? stock < 4
            ? `Only ${stock} left online`
            : 'In stock · Ships in 1–2 business days'
          : 'Currently sold out'}
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <button
          disabled={!stock}
          onClick={add}
          className="bg-black px-5 py-4 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-30"
        >
          {added ? 'Added to bag' : 'Add to bag'}
        </button>
        <button
          disabled={!stock}
          onClick={() => {
            add()
            router.push('/checkout')
          }}
          className="border border-black px-5 py-4 text-xs font-bold uppercase tracking-widest disabled:opacity-30"
        >
          Buy now
        </button>
      </div>
      <div className="mt-8 grid grid-cols-3 gap-2 text-center text-[9px] font-bold uppercase tracking-wider text-black/45">
        <span>Premium cotton</span>
        <span>Easy returns</span>
        <span>Secure checkout</span>
      </div>
    </div>
  )
}
