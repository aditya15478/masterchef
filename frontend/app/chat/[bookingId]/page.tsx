'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Send, Loader2 } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { MessageBubble } from '@/components/chat/MessageBubble'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/auth.store'
import { useSocket } from '@/hooks/useSocket'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import type { ChatMessage, Booking } from '@/types'

// ── ChatRoomPage ──────────────────────────────────────────────

export default function ChatRoomPage() {
  const params   = useParams<{ bookingId: string }>()
  const router   = useRouter()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const { toast }= useToast()

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  const { joinRoom, leaveRoom, onEvent } = useSocket()

  const [messages, setMessages]   = React.useState<ChatMessage[]>([])
  const [booking, setBooking]     = React.useState<Booking | null>(null)
  const [loading, setLoading]     = React.useState(true)
  const [sending, setSending]     = React.useState(false)
  const [input, setInput]         = React.useState('')

  const scrollRef    = React.useRef<HTMLDivElement>(null)
  const inputRef     = React.useRef<HTMLInputElement>(null)

  const bookingId = params.bookingId

  // ── Load history + join room ──────────────────────────────────

  React.useEffect(() => {
    if (!bookingId) return

    Promise.all([
      apiClient.get<{ data: Booking }>(`/api/v1/bookings/${bookingId}`),
      apiClient.get<{ data: ChatMessage[] }>(`/api/v1/chat/booking/${bookingId}`),
    ])
      .then(([bRes, mRes]) => {
        setBooking(bRes.data.data)
        setMessages(mRes.data.data)
        apiClient.patch(`/api/v1/chat/booking/${bookingId}/read`).catch(() => {})
      })
      .catch(() => toast({ title: 'Failed to load chat', variant: 'destructive' }))
      .finally(() => setLoading(false))

    joinRoom(bookingId)
    return () => leaveRoom(bookingId)
  }, [bookingId, joinRoom, leaveRoom, toast])

  // ── Subscribe to incoming messages ───────────────────────────

  React.useEffect(() => {
    const unsub = onEvent('chat:receive', (payload) => {
      const msg = payload as ChatMessage
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev
        return [...prev, msg]
      })
    })
    return unsub
  }, [onEvent])

  // ── Auto-scroll to bottom ─────────────────────────────────────

  React.useEffect(() => {
    const el = scrollRef.current
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    }
  }, [messages])

  // ── Mark messages as seen ─────────────────────────────────────

  React.useEffect(() => {
    if (!bookingId || !user) return
    const hasUnread = messages.some((m) => m.receiverId === user.id && !m.seen)
    if (hasUnread) {
      apiClient.patch(`/api/v1/chat/booking/${bookingId}/read`).catch(() => {})
      setMessages((prev) =>
        prev.map((m) => (m.receiverId === user.id ? { ...m, seen: true } : m)),
      )
    }
  }, [messages, bookingId, user])

  // ── Send message ──────────────────────────────────────────────

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || !bookingId || !user) return

    setSending(true)
    const optimisticId = `opt-${Date.now()}`

    const otherParty = user.id === booking?.userId ? booking?.chef : booking?.user
    const receiverId = otherParty?.id ?? ''

    // Optimistic update
    const optimistic: ChatMessage = {
      id: optimisticId,
      bookingId,
      senderId: user.id,
      receiverId,
      message: text,
      seen: false,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimistic])
    setInput('')

    try {
      const { data } = await apiClient.post<{ data: ChatMessage }>(
        `/api/v1/chat/booking/${bookingId}`,
        { message: text, receiverId },
      )
      // Replace optimistic with real message
      setMessages((prev) =>
        prev.map((m) => (m.id === optimisticId ? data.data : m)),
      )
    } catch {
      // Remove failed optimistic message
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId))
      toast({ title: 'Failed to send message', variant: 'destructive' })
      setInput(text)
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // ── Helpers ───────────────────────────────────────────────────

  function initials(name: string) {
    return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  }

  const otherParty = user
    ? user.id === booking?.userId
      ? booking?.chef
      : booking?.user
    : null

  if (!isHydrated || !user) return null

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-32">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout className="pt-20 pb-24 md:pt-24 md:pb-8">
      <div className="flex h-[calc(100svh-11.5rem)] min-h-[420px] w-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-card-md md:h-[calc(100svh-8.5rem)]">
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 border-b border-border bg-primary-50/60 px-4 py-3">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-primary hover:bg-primary-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          {otherParty && (
            <>
              <Avatar className="h-10 w-10 ring-2 ring-white">
                <AvatarImage src={otherParty.profileImage ?? undefined} alt={otherParty.name} />
                <AvatarFallback className="bg-primary-100 text-xs font-semibold text-primary">
                  {initials(otherParty.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-display text-sm font-semibold text-foreground">{otherParty.name}</p>
                {booking?.request?.dishName && (
                  <p className="text-xs text-muted-foreground">{booking.request.dishName}</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto bg-background px-4 py-5 space-y-3 bg-dots"
          aria-label="Chat messages"
          aria-live="polite"
          aria-relevant="additions"
        >
          {messages.length === 0 && (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-muted-foreground">
                No messages yet. Say hello!
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isSent={msg.senderId === user?.id}
            />
          ))}
        </div>

        {/* Input bar */}
        <div className="shrink-0 border-t border-border bg-card px-4 py-3">
          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage() }}
            className="flex items-center gap-2"
          >
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message…"
              autoComplete="off"
              aria-label="Message input"
              className="flex-1 rounded-full"
            />
            <Button
              type="submit"
              size="icon"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="h-11 w-11 shrink-0 rounded-full"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
