import Image from 'next/image'

type ProductImageProps = {
  src: string
  alt: string
  sizes: string
  priority?: boolean
  loading?: 'eager' | 'lazy'
  variant?: 'default' | 'thumbnail'
  className?: string
  foregroundClassName?: string
  foregroundStyle?: React.CSSProperties
}

/**
 * Shared product image frame with a softly blurred, brightened cover backdrop
 * and a centered, uncropped `object-contain` foreground.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  priority = false,
  loading,
  variant = 'default',
  className = '',
  foregroundClassName = '',
  foregroundStyle,
}: ProductImageProps) {
  const effectiveLoading = loading ?? (priority ? 'eager' : 'lazy')
  const blurValue = variant === 'thumbnail' ? 'blur(10px)' : 'blur(28px)'

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <Image
        src={src}
        alt=""
        aria-hidden="true"
        fill
        priority={priority}
        loading={effectiveLoading}
        sizes={sizes}
        className="pointer-events-none select-none object-cover object-center scale-[1.2] brightness-110"
        style={{ filter: blurValue }}
      />
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        loading={effectiveLoading}
        sizes={sizes}
        className={`relative object-contain object-center ${foregroundClassName}`}
        style={foregroundStyle}
      />
    </div>
  )
}
