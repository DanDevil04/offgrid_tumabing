'use client'

import { useEffect, useState } from 'react'
import { Icon } from '@/components/icons'
import { ProductImage } from '@/components/product-image'

type GalleryImage = {
  src: string
  alt: string
  label: string
}

export function ProductGallery({
  images,
  productName,
}: {
  images: GalleryImage[]
  productName: string
}) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 })

  const safeIndex = activeIndex < images.length ? activeIndex : 0
  const activeImage = images[safeIndex] ?? images[0]
  const imagesKey = images.map((img) => img.src).join('|')

  // Reset hover zoom when slide or image set changes
  useEffect(() => {
    setZoomed(false)
    setZoomOrigin({ x: 50, y: 50 })
  }, [safeIndex, imagesKey])

  if (!activeImage) {
    return (
      <div className="grid aspect-[4/5] place-items-center bg-[#e5e5df] text-xs font-bold uppercase tracking-[.18em] text-black/35">
        Image coming soon
      </div>
    )
  }

  const showControls = images.length > 1
  const selectIndex = (index: number) => {
    setZoomed(false)
    setActiveIndex(index)
  }
  const selectPrevious = () => selectIndex((safeIndex - 1 + images.length) % images.length)
  const selectNext = () => selectIndex((safeIndex + 1) % images.length)

  return (
    <section aria-label={`${productName} image gallery`}>
      <div
        className="relative aspect-[4/5] overflow-hidden bg-[#e5e5df] sm:aspect-[8/7]"
        onMouseEnter={() => setZoomed(true)}
        onMouseLeave={() => {
          setZoomed(false)
          setZoomOrigin({ x: 50, y: 50 })
        }}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          if (!rect.width || !rect.height) return
          const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100))
          const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100))
          setZoomOrigin({ x, y })
        }}
      >
        {images.map((image, index) => {
          const isActive = index === safeIndex
          return (
            <div
              key={`${image.src}-${index}`}
              className={`absolute inset-0 transition-opacity duration-500 ${
                isActive ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              <ProductImage
                src={image.src}
                alt={image.alt}
                priority={index === 0}
                loading={index === 0 ? 'eager' : 'lazy'}
                sizes="(max-width: 1024px) 100vw, 62vw"
                foregroundClassName="transition-transform duration-300 ease-out"
                foregroundStyle={{
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  transform: isActive && zoomed ? 'scale(1.35)' : 'scale(1)',
                }}
              />
            </div>
          )
        })}

        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
          <span className="bg-black px-3 py-2 text-[9px] font-bold uppercase tracking-[.2em] text-white">
            {activeImage.label}
          </span>
          <span className="bg-[#f7f7f3] px-3 py-2 text-[9px] font-bold tracking-[.18em] text-black">
            {String(safeIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
          </span>
        </div>

        {showControls && (
          <div className="absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-between px-4">
            <button
              type="button"
              onClick={selectPrevious}
              aria-label="Show previous product image"
              className="grid size-11 place-items-center bg-[#f7f7f3] text-black transition-colors hover:bg-black hover:text-white"
            >
              <Icon name="arrow" className="size-5 rotate-180" />
            </button>
            <button
              type="button"
              onClick={selectNext}
              aria-label="Show next product image"
              className="grid size-11 place-items-center bg-[#f7f7f3] text-black transition-colors hover:bg-black hover:text-white"
            >
              <Icon name="arrow" className="size-5" />
            </button>
          </div>
        )}
      </div>

      {showControls && (
        <div className={`mt-3 grid gap-3 ${images.length >= 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}>
          {images.map((image, index) => (
            <button
              key={`${image.src}-selector-${index}`}
              type="button"
              onClick={() => selectIndex(index)}
              aria-label={`Show ${image.label.toLowerCase()} image`}
              aria-current={index === safeIndex ? 'true' : undefined}
              className={`flex items-center gap-3 border p-2 text-[10px] font-bold uppercase tracking-[.16em] transition-colors ${
                index === safeIndex
                  ? 'border-black bg-black text-white'
                  : 'border-black/15 bg-transparent text-black hover:border-black'
              }`}
            >
              <span className="relative block size-11 shrink-0 overflow-hidden bg-[#e5e5df]">
                <ProductImage
                  src={image.src}
                  alt={image.alt}
                  variant="thumbnail"
                  loading="lazy"
                  sizes="44px"
                />
              </span>
              <span className="flex-1 text-left">{image.label}</span>
              <span className="pr-2">{String(index + 1).padStart(2, '0')}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
