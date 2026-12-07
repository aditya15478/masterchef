'use client'

import * as React from 'react'
import {
  ArrowDownLeft, ArrowUpRight, Banknote, Building2, CreditCard, Landmark,
  Loader2, Plus, Smartphone, Trash2, Wallet,
} from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/useToast'
import {
  getWallet, topUpWallet, withdrawWallet, saveBankAccount, removeBankAccount,
} from '@/services/wallet.service'
import type { TopUpMethod, WalletData } from '@/services/wallet.service'
import { cn } from '@/lib/utils'

export const inr = (n: number) =>
  `${n < 0 ? '−' : ''}₹${Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const errMsg = (e: unknown, fallback: string) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback

export const TOPUP_METHODS: { id: TopUpMethod; label: string; icon: React.ElementType }[] = [
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'NETBANKING', label: 'Netbanking', icon: Landmark },
  { id: 'CARD', label: 'Card', icon: CreditCard },
]

// ── Add money (shared with the checkout picker) ──────────────────────────────

export function AddMoneyForm({
  initialAmount = 500,
  minAmount = 10,
  onDone,
  cta = 'Add money',
}: {
  initialAmount?: number
  minAmount?: number
  onDone: (balance: number) => void
  cta?: string
}) {
  const { toast } = useToast()
  const [amount, setAmount] = React.useState(String(Math.max(initialAmount, minAmount)))
  const [method, setMethod] = React.useState<TopUpMethod>('UPI')
  const [busy, setBusy] = React.useState(false)

  async function submit() {
    const n = Number(amount)
    if (!n || n < minAmount) {
      toast({ title: `Enter at least ${inr(minAmount)}`, variant: 'destructive' })
      return
    }
    setBusy(true)
    try {
      const res = await topUpWallet(n, method)
      toast({ title: 'Money added', description: `New balance ${inr(res.data.balance)}` })
      onDone(res.data.balance)
    } catch (e) {
      toast({ title: 'Could not add money', description: errMsg(e, 'Please try again'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="topup-amount">Amount (₹)</label>
        <Input id="topup-amount" type="number" min={minAmount} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <div className="mt-2 flex flex-wrap gap-2">
          {[200, 500, 1000, 2000].map((q) => (
            <button key={q} type="button" onClick={() => setAmount(String(q))}
              className="rounded-full border border-border px-3 py-1 text-xs font-medium hover:border-primary hover:text-primary">
              +{q}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">Pay with</p>
        <div className="grid grid-cols-3 gap-2">
          {TOPUP_METHODS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setMethod(id)}
              className={cn('flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-medium transition',
                method === id ? 'border-primary bg-primary-50 text-primary-900' : 'border-border text-muted-foreground hover:border-primary/50')}>
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Demo mode: no real money moves — top-ups succeed instantly until a live gateway is connected.
        </p>
      </div>
      <Button onClick={submit} disabled={busy} className="w-full gap-2">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {cta}
      </Button>
    </div>
  )
}

// ── Bank account form ────────────────────────────────────────────────────────

function BankForm({ onSaved }: { onSaved: () => void }) {
  const { toast } = useToast()
  const [f, setF] = React.useState({ holderName: '', bankName: '', accountNumber: '', ifsc: '', upiId: '' })
  const [busy, setBusy] = React.useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await saveBankAccount({ ...f, upiId: f.upiId || undefined })
      toast({ title: 'Bank account linked' })
      onSaved()
    } catch (err) {
      toast({ title: 'Could not save', description: errMsg(err, 'Check the details and try again'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Input placeholder="Account holder name" value={f.holderName} onChange={set('holderName')} required />
      <Input placeholder="Bank name" value={f.bankName} onChange={set('bankName')} required />
      <Input placeholder="Account number" inputMode="numeric" value={f.accountNumber} onChange={set('accountNumber')} required />
      <Input placeholder="IFSC (e.g. HDFC0001234)" value={f.ifsc} onChange={set('ifsc')} required />
      <Input placeholder="UPI ID (optional)" value={f.upiId} onChange={set('upiId')} />
      <Button type="submit" disabled={busy} className="w-full gap-2">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        Link bank account
      </Button>
    </form>
  )
}

// ── Panel ────────────────────────────────────────────────────────────────────

type Modal = null | 'add' | 'withdraw' | 'bank'

export function WalletPanel({ role }: { role: 'USER' | 'CHEF' }) {
  const { toast } = useToast()
  const [wallet, setWallet] = React.useState<WalletData | null>(null)
  const [modal, setModal] = React.useState<Modal>(null)
  const [wAmount, setWAmount] = React.useState('')
  const [busy, setBusy] = React.useState(false)

  const load = React.useCallback(() => {
    getWallet().then((r) => setWallet(r.data)).catch(() => null)
  }, [])
  React.useEffect(load, [load])

  async function withdraw() {
    const n = Number(wAmount)
    if (!n) return
    setBusy(true)
    try {
      await withdrawWallet(n)
      toast({ title: 'Withdrawal initiated', description: `${inr(n)} is on its way to your bank account.` })
      setModal(null)
      setWAmount('')
      load()
    } catch (e) {
      toast({ title: 'Could not withdraw', description: errMsg(e, 'Please try again'), variant: 'destructive' })
    } finally {
      setBusy(false)
    }
  }

  async function unlink() {
    await removeBankAccount().catch(() => null)
    load()
  }

  const balance = wallet?.balance ?? 0

  return (
    <section className="rounded-2xl border border-border bg-white p-5 shadow-card" aria-label="Wallet">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-800">
            <Wallet className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Wallet balance</p>
            <p className={cn('font-display text-3xl font-bold tabular-nums', balance < 0 ? 'text-red-600' : 'text-foreground')}>
              {wallet ? inr(balance) : '—'}
            </p>
            {balance < 0 && (
              <p className="text-xs text-red-600">
                {role === 'CHEF' ? 'Penalties will be settled against your next earnings.' : 'Add money to clear the dues.'}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {role === 'USER' && (
            <Button onClick={() => setModal('add')} className="gap-2">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add money
            </Button>
          )}
          <Button variant="outline" onClick={() => (wallet?.bankAccount ? setModal('withdraw') : setModal('bank'))} className="gap-2">
            <Banknote className="h-4 w-4" aria-hidden="true" /> Withdraw
          </Button>
          {role === 'CHEF' && (
            <Button variant="ghost" onClick={() => setModal('add')} className="gap-2 text-muted-foreground">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add money
            </Button>
          )}
        </div>
      </div>

      {/* Linked bank */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/60 px-4 py-3 text-sm">
        {wallet?.bankAccount ? (
          <>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="font-medium">{wallet.bankAccount.bankName}</span>
              <span className="text-muted-foreground">{wallet.bankAccount.accountNumber} · {wallet.bankAccount.ifsc}</span>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => setModal('bank')}>Change</Button>
              <Button size="sm" variant="ghost" onClick={unlink} aria-label="Remove bank account">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </>
        ) : (
          <>
            <span className="text-muted-foreground">No bank account linked — link one to withdraw your balance.</span>
            <Button size="sm" variant="outline" onClick={() => setModal('bank')}>Link bank account</Button>
          </>
        )}
      </div>

      {/* Ledger */}
      {wallet && wallet.transactions.length > 0 && (
        <ul className="mt-4 divide-y divide-border/70 rounded-xl border border-border/70 text-sm">
          {wallet.transactions.slice(0, 8).map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                  t.amount < 0 ? 'bg-red-50 text-red-600' : 'bg-primary-50 text-primary')}>
                  {t.amount < 0 ? <ArrowUpRight className="h-4 w-4" aria-hidden="true" /> : <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(t.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
              <span className={cn('shrink-0 font-semibold tabular-nums', t.amount < 0 ? 'text-red-600' : 'text-primary')}>
                {t.amount < 0 ? '−' : '+'}₹{Math.abs(t.amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={modal !== null} onOpenChange={(o) => !o && setModal(null)}>
        <DialogContent className="max-w-md rounded-3xl bg-white">
          {modal === 'add' && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">Add money to wallet</DialogTitle>
                <DialogDescription>Use your wallet to pay for bookings instantly.</DialogDescription>
              </DialogHeader>
              <AddMoneyForm onDone={() => { setModal(null); load() }} />
            </>
          )}
          {modal === 'withdraw' && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">Withdraw to bank</DialogTitle>
                <DialogDescription>
                  Available: {inr(Math.max(balance, 0))} · to {wallet?.bankAccount?.bankName} {wallet?.bankAccount?.accountNumber}
                </DialogDescription>
              </DialogHeader>
              <Input type="number" min={100} placeholder="Amount (min ₹100)" value={wAmount} onChange={(e) => setWAmount(e.target.value)} />
              <Button onClick={withdraw} disabled={busy || !wAmount} className="w-full gap-2">
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Withdraw
              </Button>
            </>
          )}
          {modal === 'bank' && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">Link your bank account</DialogTitle>
                <DialogDescription>Withdrawals are sent to this account.</DialogDescription>
              </DialogHeader>
              <BankForm onSaved={() => { setModal(null); load() }} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
