'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useForm, type SubmitHandler } from 'react-hook-form'
import {
  User,
  Lock,
  Bell,
  AlertTriangle,
  Loader2,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { cn } from '@/lib/utils'

// ── Tab type ──────────────────────────────────────────────────

type Tab = 'account' | 'security' | 'notifications' | 'danger'

// ── Form types ────────────────────────────────────────────────

interface AccountForm { email: string; phone: string }

interface PasswordForm {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

interface NotificationPrefs {
  bookingRequests: boolean
  bookingUpdates: boolean
  paymentReceived: boolean
  newMessages: boolean
  newReviews: boolean
  marketing: boolean
}

const DEFAULT_PREFS: NotificationPrefs = {
  bookingRequests: true,
  bookingUpdates:  true,
  paymentReceived: true,
  newMessages:     true,
  newReviews:      true,
  marketing:       false,
}

// ── SettingsPage ──────────────────────────────────────────────

export default function SettingsPage() {
  const { user, clearAuth, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const router = useRouter()
  const { toast } = useToast()

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  const [activeTab, setActiveTab] = React.useState<Tab>('account')
  const [showCurrent, setShowCurrent] = React.useState(false)
  const [showNew, setShowNew]         = React.useState(false)
  const [prefs, setPrefs]             = React.useState<NotificationPrefs>(DEFAULT_PREFS)
  const [savingPrefs, setSavingPrefs] = React.useState(false)
  const [deleteConfirm, setDeleteConfirm] = React.useState('')
  const [deleting, setDeleting]       = React.useState(false)

  // ── Account form ──────────────────────────────────────────────
  const {
    register: regAcc,
    handleSubmit: handleAcc,
    formState: { isSubmitting: accSaving, errors: accErrors },
  } = useForm<AccountForm>({
    defaultValues: { email: user?.email ?? '', phone: user?.phone ?? '' },
  })

  // ── Password form ─────────────────────────────────────────────
  const {
    register: regPwd,
    handleSubmit: handlePwd,
    formState: { isSubmitting: pwdSaving, errors: pwdErrors },
    watch: watchPwd,
    reset: resetPwd,
  } = useForm<PasswordForm>()

  // Load notification prefs
  React.useEffect(() => {
    apiClient
      .get<{ data: NotificationPrefs }>('/api/v1/users/me/notification-prefs')
      .then(({ data }) => setPrefs(data.data))
      .catch(() => toast({ title: 'Could not load notification preferences', variant: 'destructive' }))
  }, [toast])

  // ── Account save ──────────────────────────────────────────────

  const onAccountSave: SubmitHandler<AccountForm> = async (values) => {
    try {
      await apiClient.patch('/api/v1/users/profile', { phone: values.phone })
      toast({ title: 'Account updated' })
    } catch {
      toast({ title: 'Failed to update account', variant: 'destructive' })
    }
  }

  // ── Password save ─────────────────────────────────────────────

  const onPasswordSave: SubmitHandler<PasswordForm> = async (values) => {
    try {
      await apiClient.post('/api/v1/auth/change-password', {
        oldPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.newPassword,
      })
      toast({ title: 'Password changed', description: 'Please sign in again.' })
      resetPwd()
    } catch {
      toast({ title: 'Failed to change password', variant: 'destructive' })
    }
  }

  // ── Notification prefs save ───────────────────────────────────

  const savePrefs = async (key: keyof NotificationPrefs, value: boolean) => {
    const updated = { ...prefs, [key]: value }
    setPrefs(updated)
    setSavingPrefs(true)
    try {
      await apiClient.put('/api/v1/users/me/notification-prefs', updated)
    } catch {
      setPrefs(prefs) // rollback
      toast({ title: 'Failed to save preferences', variant: 'destructive' })
    } finally {
      setSavingPrefs(false)
    }
  }

  // ── Delete account ────────────────────────────────────────────

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE' || !user) return
    setDeleting(true)
    try {
      await apiClient.delete(`/api/v1/users/${user.id}`)
      clearAuth()
      router.replace('/login')
    } catch {
      toast({ title: 'Failed to delete account', variant: 'destructive' })
    } finally {
      setDeleting(false)
    }
  }

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'account',       label: 'Account',       icon: User },
    { id: 'security',      label: 'Security',       icon: Lock },
    { id: 'notifications', label: 'Notifications',  icon: Bell },
    { id: 'danger',        label: 'Danger Zone',    icon: AlertTriangle },
  ]

  const NOTIFICATION_LABELS: { key: keyof NotificationPrefs; label: string; description: string }[] = [
    { key: 'bookingRequests', label: 'Booking Requests',   description: 'New booking offers and requests.' },
    { key: 'bookingUpdates',  label: 'Booking Updates',    description: 'Status changes on your bookings.' },
    { key: 'paymentReceived', label: 'Payment Received',   description: 'When a payment is processed.' },
    { key: 'newMessages',     label: 'New Messages',       description: 'Chat messages from chefs or customers.' },
    { key: 'newReviews',      label: 'New Reviews',        description: 'When someone reviews you.' },
    { key: 'marketing',       label: 'Promotions',         description: 'Platform offers and feature announcements.' },
  ]

  if (!isHydrated || !user) return null

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header */}
        <div>
          <p className="eyebrow">Preferences</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">Settings</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Manage your account preferences and security.
          </p>
        </div>

        {/* Tab strip */}
        <div role="tablist" aria-label="Settings sections" className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={cn(
                'flex items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0',
                activeTab === id
                  ? 'border-primary bg-primary text-white shadow-card'
                  : 'border-border bg-white text-muted-foreground hover:border-primary/40 hover:bg-primary-50 hover:text-primary',
                id === 'danger' && activeTab === 'danger' && 'border-red-500 bg-red-600 text-white',
                id === 'danger' && activeTab !== 'danger' && 'hover:border-red-300 hover:bg-red-50 hover:text-red-600',
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {/* Account tab */}
        {activeTab === 'account' && (
          <Card className="rounded-2xl border-border bg-white shadow-card" role="tabpanel">
            <CardHeader>
              <CardTitle className="font-display">Account Details</CardTitle>
              <CardDescription>Update your email address and phone number.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAcc(onAccountSave)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="acc-email">Email address</Label>
                  <Input
                    id="acc-email"
                    type="email"
                    disabled
                    {...regAcc('email')}
                  />
                  <p className="text-xs text-muted-foreground">
                    Email cannot be changed. Contact support if you need to update it.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="acc-phone">Phone number</Label>
                  <Input
                    id="acc-phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    {...regAcc('phone')}
                  />
                </div>

                <Separator />
                <div className="flex justify-end">
                  <Button type="submit" disabled={accSaving} className="gap-2">
                    {accSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Save changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Security tab */}
        {activeTab === 'security' && (
          <Card className="rounded-2xl border-border bg-white shadow-card" role="tabpanel">
            <CardHeader>
              <CardTitle className="font-display">Change Password</CardTitle>
              <CardDescription>
                Use a strong password at least 8 characters long.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePwd(onPasswordSave)} className="space-y-4">
                {/* Current password */}
                <div className="space-y-1.5">
                  <Label htmlFor="current-password">Current password</Label>
                  <div className="relative">
                    <Input
                      id="current-password"
                      type={showCurrent ? 'text' : 'password'}
                      {...regPwd('currentPassword', { required: 'Current password is required' })}
                      aria-invalid={!!pwdErrors.currentPassword}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent((v) => !v)}
                      aria-label={showCurrent ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                    >
                      {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {pwdErrors.currentPassword && (
                    <p className="text-xs text-destructive">{pwdErrors.currentPassword.message}</p>
                  )}
                </div>

                {/* New password */}
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showNew ? 'text' : 'password'}
                      {...regPwd('newPassword', {
                        required: 'New password is required',
                        minLength: { value: 8, message: 'Minimum 8 characters' },
                      })}
                      aria-invalid={!!pwdErrors.newPassword}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      aria-label={showNew ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                    >
                      {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {pwdErrors.newPassword && (
                    <p className="text-xs text-destructive">{pwdErrors.newPassword.message}</p>
                  )}
                </div>

                {/* Confirm password */}
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirm new password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    {...regPwd('confirmPassword', {
                      required: 'Please confirm your password',
                      validate: (v) =>
                        v === watchPwd('newPassword') || 'Passwords do not match',
                    })}
                    aria-invalid={!!pwdErrors.confirmPassword}
                  />
                  {pwdErrors.confirmPassword && (
                    <p className="text-xs text-destructive">{pwdErrors.confirmPassword.message}</p>
                  )}
                </div>

                <Separator />
                <div className="flex justify-end">
                  <Button type="submit" disabled={pwdSaving} className="gap-2">
                    {pwdSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    Change password
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Notifications tab */}
        {activeTab === 'notifications' && (
          <Card className="rounded-2xl border-border bg-white shadow-card" role="tabpanel">
            <CardHeader>
              <CardTitle className="font-display">Notification Preferences</CardTitle>
              <CardDescription>
                Choose which notifications you want to receive.
                {savingPrefs && (
                  <span className="ml-2 text-xs text-muted-foreground">Saving…</span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border" role="list">
                {NOTIFICATION_LABELS.map(({ key, label, description }) => (
                  <li
                    key={key}
                    className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{label}</p>
                      <p className="text-xs text-muted-foreground">{description}</p>
                    </div>
                    {/* Custom toggle */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs[key]}
                      aria-label={`Toggle ${label}`}
                      onClick={() => savePrefs(key, !prefs[key])}
                      className={cn(
                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        prefs[key] ? 'bg-primary' : 'bg-primary-100',
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-card transition-transform',
                          prefs[key] ? 'translate-x-5' : 'translate-x-0',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Danger Zone tab */}
        {activeTab === 'danger' && (
          <Card className="rounded-2xl border-red-200 bg-white shadow-card" role="tabpanel">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" aria-hidden="true" />
                <CardTitle className="text-red-700">Danger Zone</CardTitle>
              </div>
              <CardDescription>
                These actions are permanent and cannot be undone.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <h3 className="text-sm font-semibold text-red-800">
                  Delete your account
                </h3>
                <p className="mt-1 text-sm text-red-700">
                  This will permanently delete your account, all bookings, messages, and payment
                  history. This action cannot be reversed.
                </p>

                <div className="mt-4 space-y-2">
                  <Label
                    htmlFor="delete-confirm"
                    className="text-xs text-red-700"
                  >
                    Type <span className="font-mono font-bold">DELETE</span> to confirm
                  </Label>
                  <Input
                    id="delete-confirm"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    placeholder="DELETE"
                    className="border-red-300 bg-background focus:ring-red-400"
                    aria-describedby="delete-confirm-hint"
                  />
                  <p id="delete-confirm-hint" className="text-[11px] text-red-600/70">
                    This action is immediate and irreversible.
                  </p>
                </div>

                <Button
                  variant="destructive"
                  disabled={deleteConfirm !== 'DELETE' || deleting}
                  onClick={handleDeleteAccount}
                  className="mt-4 gap-2"
                >
                  {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Delete my account
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
