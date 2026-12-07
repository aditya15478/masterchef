import apiClient from '@/lib/axios'
import type { ApiResponse, Payment } from '@/types'

export type WalletTxnType =
  | 'CANCELLATION_PENALTY' | 'CANCELLATION_FEE' | 'EARNING' | 'ADJUSTMENT'
  | 'TOPUP' | 'WITHDRAWAL' | 'BOOKING_PAYMENT' | 'BOOKING_EARNING' | 'REFUND' | 'PLATFORM_FEE'

export interface WalletTxn {
  id: string
  bookingId: string | null
  type: WalletTxnType
  amount: number
  description: string
  createdAt: string
}

export interface BankAccount {
  holderName: string
  bankName: string
  accountNumber: string // masked by the server
  ifsc: string
  upiId: string | null
}

export interface WalletData {
  balance: number
  transactions: WalletTxn[]
  bankAccount: BankAccount | null
}

export type TopUpMethod = 'UPI' | 'NETBANKING' | 'CARD'

const base = '/api/v1/wallet'

export const getWallet = async () =>
  (await apiClient.get<ApiResponse<WalletData>>(base)).data

export const topUpWallet = async (amount: number, method: TopUpMethod) =>
  (await apiClient.post<ApiResponse<{ balance: number }>>(`${base}/topup`, { amount, method })).data

export const withdrawWallet = async (amount: number) =>
  (await apiClient.post<ApiResponse<{ balance: number }>>(`${base}/withdraw`, { amount })).data

export const saveBankAccount = async (data: {
  holderName: string; bankName: string; accountNumber: string; ifsc: string; upiId?: string
}) => (await apiClient.put<ApiResponse<BankAccount>>(`${base}/bank-account`, data)).data

export const removeBankAccount = async () =>
  (await apiClient.delete<ApiResponse<null>>(`${base}/bank-account`)).data

export const payBookingFromWallet = async (bookingId: string) =>
  (await apiClient.post<ApiResponse<Payment>>(`${base}/pay`, { bookingId })).data

export const choosePayAtDelivery = async (bookingId: string) =>
  (await apiClient.post<ApiResponse<Payment>>(`${base}/pay-at-delivery`, { bookingId })).data

export const confirmCashReceived = async (bookingId: string) =>
  (await apiClient.post<ApiResponse<Payment>>(`${base}/confirm-cash`, { bookingId })).data
