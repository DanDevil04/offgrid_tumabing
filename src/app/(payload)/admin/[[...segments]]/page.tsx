/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. MODIFY AT YOUR OWN RISK. */
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getPayloadAdmin } from '@/lib/admin-auth'

import config from '@payload-config'
import { RootPage, generatePageMetadata } from '@payloadcms/next/views'
import { importMap } from '../importMap'

type Args = {
  params: Promise<{
    segments: string[]
  }>
  searchParams: Promise<{
    [key: string]: string | string[]
  }>
}

export const generateMetadata = ({ params, searchParams }: Args): Promise<Metadata> =>
  generatePageMetadata({ config, params, searchParams })

const Page = async ({ params, searchParams }: Args) => {
  const { segments = [] } = await params
  if (segments[0] === 'logout') redirect('/admin-sign-out')
  const session = await getPayloadAdmin()
  if (session?.user.role === 'staff') redirect('/staff/dashboard')
  if (session && (segments.length === 0 || segments[0] === 'login')) redirect('/admin-dashboard')
  return RootPage({ config, params, searchParams, importMap })
}

export default Page
