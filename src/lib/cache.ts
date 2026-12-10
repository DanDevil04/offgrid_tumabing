/**
 * Revalidates Next.js cache tags when running inside a Next.js server context.
 * No-ops safely when invoked from standalone CLI scripts or seeders.
 */
export async function safeRevalidateTags(...tags: string[]): Promise<void> {
  try {
    const { revalidateTag } = await import('next/cache')
    for (const tag of tags) {
      revalidateTag(tag, 'max')
    }
  } catch {
    // Outside Next.js request/static generation store
  }
}
