import { OrderTracker } from '@/components/order-tracker'

export default function TrackOrderPage() {
  return (
    <main className="mx-auto min-h-[70vh] max-w-[1000px] px-5 py-16 md:px-8 md:py-24">
      <div className="mb-10 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
          Customer portal
        </p>
        <h1 className="mt-4 text-5xl font-black uppercase tracking-[-.06em] md:text-7xl">
          Track your order.
        </h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-black/50">
          Enter the order reference from your confirmation and the email used at checkout.
        </p>
      </div>
      <OrderTracker />
    </main>
  )
}
