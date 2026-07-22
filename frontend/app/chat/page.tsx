'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MessageSquare } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/common/EmptyState'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { cn } from '@/lib/utils'

// ── Types ─────────────────────────────────────────────────────

interface Conversation {
  bookingId: string
  otherPartyId: string
  otherPartyName: string
  otherPartyImage: string | null
  lastMessage: string
  lastMessageTime: string
  unreadCount: number
  dishName: string
}

// ── Helpers ───────────────────────────────────────────────────

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins  = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days  = Math.floor(diff / 86_400_000)
  if (mins < 1)   return 'just now'
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7)   return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

// ── ChatListPage ──────────────────────────────────────────────

export default function ChatListPage() {
  const router = useRouter()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const { toast } = useToast()

  const [conversations, setConversations] = React.useState<Conversation[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  React.useEffect(() => {
    apiClient
      .get<{ data: Conversation[] }>('/api/v1/chat/conversations')
      .then(({ data }) => setConversations(data.data))
      .catch(() => toast({ title: 'Failed to load conversations', variant: 'destructive' }))
      .finally(() => setLoading(false))
  }, [toast])

  if (!isHydrated || !user) return null

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Messages</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your active conversations with{' '}
            {user.role === 'CHEF' ? 'customers' : 'chefs'}.
          </p>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No conversations yet"
            description="Conversations appear once your booking is confirmed."
          />
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card shadow-card overflow-hidden">
            {conversations.map((conv) => (
              <li key={conv.bookingId}>
                <Link
                  href={`/chat/${conv.bookingId}`}
                  className={cn(
                    'flex items-center gap-4 px-5 py-4 hover:bg-brand-surface/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    conv.unreadCount > 0 && 'bg-primary/[0.03]',
                  )}
                  aria-label={`Chat with ${conv.otherPartyName} about ${conv.dishName}`}
                >
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <Avatar className="h-11 w-11">
                      <AvatarImage src={conv.otherPartyImage ?? undefined} alt={conv.otherPartyName} />
                      <AvatarFallback className="text-sm font-medium">
                        {initials(conv.otherPartyName)}
                      </AvatarFallback>
                    </Avatar>
                    {conv.unreadCount > 0 && (
                      <span
                        className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white"
                        aria-label={`${conv.unreadCount} unread`}
                      >
                        {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p
                        className={cn(
                          'truncate text-sm',
                          conv.unreadCount > 0
                            ? 'font-semibold text-foreground'
                            : 'font-medium text-foreground',
                        )}
                      >
                        {conv.otherPartyName}
                      </p>
                      <time
                        dateTime={conv.lastMessageTime}
                        className="shrink-0 text-[11px] tabular-nums text-muted-foreground"
                      >
                        {formatRelativeTime(conv.lastMessageTime)}
                      </time>
                    </div>

                    <div className="mt-0.5 flex items-center gap-2">
                      <p
                        className={cn(
                          'truncate text-xs',
                          conv.unreadCount > 0 ? 'text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {conv.lastMessage}
                      </p>
                      {conv.dishName && (
                        <Badge variant="outline" className="shrink-0 text-[10px] px-1.5 py-0">
                          {conv.dishName}
                        </Badge>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardLayout>
  )
}
