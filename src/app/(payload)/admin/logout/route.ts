import { redirect } from 'next/navigation'

// Route Payload's built-in /admin/logout link to the safe OFFGRID sign-out
// confirmation page, avoiding the removed /api/admins/sso/logout endpoint.
export function GET() {
  redirect('/admin-sign-out')
}
