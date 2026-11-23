import type { Metadata } from 'next'
import { ReportsPage } from '@/components/reports/reports-page'

export const metadata: Metadata = { title: 'Report History — AI Operations Assistant' }

export default function Page() {
  return <ReportsPage />
}
