'use client'

import * as React from 'react'
import { Check, CheckCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/types'

// ── Props ─────────────────────────────────────────────────────

interface MessageBubbleProps {
  message: ChatMessage
  isSent: boolean
  /** Show sender name above the bubble (useful in group views) */
  showSender?: boolean
  className?: string
}

// ── Helpers ───────────────────────────────────────────────────

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

// ── MessageBubble ─────────────────────────────────────────────

export function MessageBubble({
  message,
  isSent,
  showSender = false,
  className,
}: MessageBubbleProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-0.5',
        isSent ? 'items-end' : 'items-start',
        className,
      )}
    >
      {/* Sender name (optional) */}
      {showSender && !isSent && message.sender?.name && (
        <p className="px-3 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {message.sender.name}
        </p>
      )}

      {/* Bubble */}
      <div
        className={cn(
          'relative max-w-[75%] rounded-2xl px-3.5 py-2 text-sm shadow-sm',
          isSent
            ? 'rounded-br-sm bg-primary text-white'
            : 'rounded-bl-sm bg-card text-foreground border border-border',
        )}
      >
        <p className="whitespace-pre-wrap break-words leading-relaxed">{message.message}</p>

        {/* Timestamp + read receipt */}
        <div
          className={cn(
            'mt-1 flex items-center gap-1 text-[10px] select-none',
            isSent ? 'justify-end text-white/70' : 'justify-end text-muted-foreground',
          )}
        >
          <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
          {isSent && (
            message.seen ? (
              <CheckCheck className="h-3 w-3 shrink-0" aria-label="Seen" />
            ) : (
              <Check className="h-3 w-3 shrink-0" aria-label="Delivered" />
            )
          )}
        </div>
      </div>
    </div>
  )
}
