type SalesOrder = {
  status?: string | null
  paymentStatus?: string | null
  isDemo?: boolean | null
  demoTransactionDate?: string | null
  createdAt: string
}

export function isRevenueOrder(order: SalesOrder) {
  return order.status !== 'cancelled' && order.paymentStatus === 'paid'
}

export function isDemoOrder(order: SalesOrder) {
  return order.isDemo === true
}

export function getSalesDate(order: SalesOrder) {
  return new Date(order.isDemo && order.demoTransactionDate ? order.demoTransactionDate : order.createdAt)
}
