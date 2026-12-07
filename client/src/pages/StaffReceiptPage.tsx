import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ErrorNotice } from '../components/data-display'
import { ReceiptDocument } from '../components/ReceiptDocument'
import { Button, PageSpinner } from '../components/ui'
import { useApi } from '../lib/useApi'
import type { ReceiptView } from '../types'

export function StaffReceiptPage() {
  const { receiptNumber } = useParams<{ receiptNumber: string }>()
  const { data, error, loading, reload } = useApi<ReceiptView>(
    `/receipts/${encodeURIComponent(receiptNumber ?? '')}`,
  )

  return (
    <div>
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link
          to="/staff/payments"
          className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Back to payments
        </Link>
        {data && (
          <Button onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" /> Print receipt
          </Button>
        )}
      </div>

      {loading && <PageSpinner />}
      {error && (
        <div className="mt-4">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}
      {data && <ReceiptDocument data={data} />}
    </div>
  )
}