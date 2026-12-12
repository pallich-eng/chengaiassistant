import type { Metadata } from 'next'
import { AccessRequestsPage } from '@/components/access/access-requests-page'

export const metadata: Metadata = { title: 'Access requests — Chief Engineers Assistant' }

export default function Page() {
  return <AccessRequestsPage />
}
