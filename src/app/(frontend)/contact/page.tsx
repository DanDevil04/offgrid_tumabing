import { ContactForm } from '@/components/contact-form'

export default function ContactPage() {
  return (
    <main className="mx-auto min-h-[70vh] max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
      <div className="grid gap-14 lg:grid-cols-[.8fr_1.2fr]">
        <section>
          <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
            OFFGRID support
          </p>
          <h1 className="mt-4 text-6xl font-black uppercase leading-[.88] tracking-[-.065em]">
            Let&apos;s
            <br />
            talk.
          </h1>
          <p className="mt-7 max-w-md text-sm leading-7 text-black/55">
            Questions about a fit, an order or a future collaboration? Send a message and our Manila
            team will get back to you.
          </p>
          <div className="mt-10 space-y-6 text-sm">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">Email</p>
              <p className="mt-2 font-bold">support@offgrid.ph</p>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">Hours</p>
              <p className="mt-2 font-bold">Monday–Saturday · 9AM–6PM</p>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">Store</p>
              <p className="mt-2 font-bold">OFFGRID Manila Flagship · Metro Manila</p>
            </div>
          </div>
        </section>
        <section className="bg-white p-6 md:p-10">
          <h2 className="text-2xl font-black uppercase">Send a message</h2>
          <p className="mt-2 text-xs text-black/45">All fields marked by the form are validated.</p>
          <div className="mt-8">
            <ContactForm />
          </div>
        </section>
      </div>
    </main>
  )
}
