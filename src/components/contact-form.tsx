'use client'

import { useRef, useState, useTransition } from 'react'
import { submitContact } from '@/app/(frontend)/contact/actions'

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setMessage(null)
        startTransition(async () => {
          const result = await submitContact({
            name: String(data.get('name')),
            email: String(data.get('email')),
            phone: String(data.get('phone')),
            subject: String(data.get('subject')) as
              | 'order-support'
              | 'product-question'
              | 'returns'
              | 'collaboration'
              | 'other',
            message: String(data.get('message')),
          })
          if (result.success) {
            formRef.current?.reset()
            setMessage({
              type: 'success',
              text: 'Message received. The OFFGRID team will respond within 1–2 business days.',
            })
          } else setMessage({ type: 'error', text: result.error ?? 'Unable to send message.' })
        })
      }}
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <ContactField name="name" label="Full name" />
        <ContactField name="email" label="Email address" type="email" />
        <ContactField name="phone" label="Contact number" required={false} />
        <label className="block">
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">Subject</span>
          <select
            name="subject"
            required
            defaultValue=""
            className="w-full border border-black/20 bg-transparent px-4 py-3.5 text-sm outline-none focus:border-black"
          >
            <option value="" disabled>
              Select a subject
            </option>
            <option value="order-support">Order support</option>
            <option value="product-question">Product question</option>
            <option value="returns">Returns and exchanges</option>
            <option value="collaboration">Collaboration</option>
            <option value="other">Other</option>
          </select>
        </label>
      </div>
      <label className="block">
        <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">Message</span>
        <textarea
          name="message"
          required
          minLength={15}
          rows={6}
          className="w-full resize-none border border-black/20 bg-transparent px-4 py-3.5 text-sm outline-none focus:border-black"
        />
      </label>
      {message && (
        <p
          role="status"
          className={`p-4 text-xs leading-5 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-800'}`}
        >
          {message.text}
        </p>
      )}
      <button
        disabled={pending}
        className="bg-black px-8 py-4 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50"
      >
        {pending ? 'Sending...' : 'Send message'}
      </button>
    </form>
  )
}

function ContactField({
  name,
  label,
  type = 'text',
  required = true,
}: {
  name: string
  label: string
  type?: string
  required?: boolean
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        className="w-full border border-black/20 bg-transparent px-4 py-3.5 text-sm outline-none focus:border-black"
      />
    </label>
  )
}
