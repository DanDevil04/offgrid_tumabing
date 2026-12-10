'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { updateProfile } from '@/app/(frontend)/profile/actions'

type ProfileValues = {
  name: string
  email: string
  phone: string
  line1: string
  barangay: string
  city: string
  province: string
  postalCode: string
}

export function ProfileForm({ values }: { values: ProfileValues }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setMessage(null)
        startTransition(async () => {
          const result = await updateProfile({
            name: String(data.get('name')),
            phone: String(data.get('phone')),
            line1: String(data.get('line1')),
            barangay: String(data.get('barangay')),
            city: String(data.get('city')),
            province: String(data.get('province')),
            postalCode: String(data.get('postalCode')),
          })
          if (result.success) {
            setMessage({ type: 'success', text: 'Profile updated successfully.' })
            router.refresh()
          } else {
            setMessage({ type: 'error', text: result.error ?? 'Unable to update profile.' })
          }
        })
      }}
      className="space-y-8"
    >
      <div>
        <h2 className="text-xl font-black uppercase">Account information</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <ProfileField name="name" label="Full name" defaultValue={values.name} required />
          <ProfileField name="email" label="Email address" defaultValue={values.email} disabled />
          <ProfileField name="phone" label="Contact number" defaultValue={values.phone} />
        </div>
      </div>
      <div>
        <h2 className="text-xl font-black uppercase">Default delivery address</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <ProfileField
              name="line1"
              label="House no., street, subdivision"
              defaultValue={values.line1}
            />
          </div>
          <ProfileField name="barangay" label="Barangay" defaultValue={values.barangay} />
          <ProfileField name="city" label="City / Municipality" defaultValue={values.city} />
          <ProfileField name="province" label="Province" defaultValue={values.province} />
          <ProfileField name="postalCode" label="Postal code" defaultValue={values.postalCode} />
        </div>
      </div>
      {message && (
        <p
          role="status"
          className={`p-3 text-xs ${message.type === 'success' ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-800'}`}
        >
          {message.text}
        </p>
      )}
      <button
        disabled={pending}
        className="bg-black px-8 py-4 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50"
      >
        {pending ? 'Saving...' : 'Save profile'}
      </button>
    </form>
  )
}

function ProfileField({
  name,
  label,
  defaultValue,
  required = false,
  disabled = false,
}: {
  name: string
  label: string
  defaultValue: string
  required?: boolean
  disabled?: boolean
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">{label}</span>
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        disabled={disabled}
        className="w-full border border-black/20 bg-transparent px-4 py-3.5 text-sm outline-none focus:border-black disabled:bg-black/5 disabled:text-black/45"
      />
    </label>
  )
}
