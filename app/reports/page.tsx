import type { Metadata } from 'next'
import { ReportsPage } from '@/components/reports/reports-page'

export const metadata: Metadata = { title: 'Report History — Chief Engineers Assistant' }

export default function Page() {
  return <ReportsPage />
}
