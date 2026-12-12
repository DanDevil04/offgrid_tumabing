import Link from 'next/link'
import { AdminShell } from '@/components/admin-shell'

export function AdminPage({
  active,
  eyebrow,
  title,
  description,
  action,
  children,
}: {
  active: string
  eyebrow: string
  title: string
  description: string
  action?: { label: string; href: string }
  children: React.ReactNode
}) {
  return (
    <AdminShell active={active}>
      <main className="og-admin-main p-5 md:p-8">
        <header className="flex flex-col justify-between gap-5 border-b border-black/10 pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.25em] text-black/40">
              {eyebrow}
            </p>
            <h1 className="mt-2 text-4xl font-black uppercase tracking-[-.055em]">{title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-black/60">{description}</p>
          </div>
          {action && (
            <Link
              href={action.href}
              className="og-admin-button w-fit bg-black px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-white"
            >
              {action.label}
            </Link>
          )}
        </header>
        <div className="pt-7">{children}</div>
      </main>
    </AdminShell>
  )
}

export function AdminStat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="og-kpi bg-white p-5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-black/60">{label}</p>
      <p className="mt-4 text-3xl font-black tracking-[-.04em] tabular-nums break-words">{value}</p>
      {note && <p className="mt-2 text-[10px] text-black/40">{note}</p>}
    </div>
  )
}
