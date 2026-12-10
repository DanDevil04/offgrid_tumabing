'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { loginCustomer, registerCustomer, logoutCustomer } from '@/app/(frontend)/account/actions'

export function AccountAuthPanel({
  initialMode = 'login',
  successPath = '/profile',
}: {
  initialMode?: 'login' | 'register'
  successPath?: string
}) {
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="flex border-b border-black/15">
        {(['login', 'register'] as const).map((value) => (
          <button
            key={value}
            onClick={() => {
              setMode(value)
              setError('')
            }}
            className={`flex-1 border-b-2 py-4 text-[10px] font-bold uppercase tracking-widest ${mode === value ? 'border-black' : 'border-transparent text-black/40'}`}
          >
            {value === 'login' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setError('')
          startTransition(async () => {
            const result =
              mode === 'login'
                ? await loginCustomer({
                    email: String(data.get('email')),
                    password: String(data.get('password')),
                  })
                : await registerCustomer({
                    name: String(data.get('name')),
                    email: String(data.get('email')),
                    password: String(data.get('password')),
                  })
            if (result.success) {
              router.push(successPath)
              router.refresh()
            } else setError(result.error ?? 'Something went wrong.')
          })
        }}
        className="space-y-5 pt-7"
      >
        {mode === 'register' && <AccountField name="name" label="Full name" />}
        <AccountField name="email" label="Email address" type="email" />
        <AccountField name="password" label="Password" type="password" />
        {error && (
          <p role="alert" className="bg-red-50 p-3 text-xs text-red-800">
            {error}
          </p>
        )}
        <button
          disabled={pending}
          className="w-full bg-black px-5 py-4 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50"
        >
          {pending ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
        <p className="text-center text-[10px] leading-5 text-black/40">
          {mode === 'login'
            ? 'Sign in to view your order history and delivery status.'
            : 'By creating an account, you agree to the OFFGRID store policies.'}
        </p>
      </form>
    </div>
  )
}

function AccountField({
  name,
  label,
  type = 'text',
}: {
  name: string
  label: string
  type?: string
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">{label}</span>
      <input
        name={name}
        type={type}
        required
        className="w-full border border-black/20 bg-transparent px-4 py-3.5 text-sm outline-none focus:border-black"
      />
    </label>
  )
}

export function LogoutButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <button
      onClick={() =>
        startTransition(async () => {
          await logoutCustomer()
          router.push('/login')
          router.refresh()
        })
      }
      disabled={pending}
      className="border border-black px-5 py-3 text-[10px] font-bold uppercase tracking-widest"
    >
      {pending ? 'Signing out...' : 'Sign out'}
    </button>
  )
}
