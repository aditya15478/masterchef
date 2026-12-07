'use client'

import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'

// ── Rules ─────────────────────────────────────────────────────
// Mirrors the backend's passwordSchema (backend/src/validators/auth.validator.ts)
// so users see exactly what's required before they submit.

const RULES: { label: string; test: (v: string) => boolean }[] = [
  { label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { label: 'One uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { label: 'One lowercase letter', test: (v) => /[a-z]/.test(v) },
  { label: 'One number', test: (v) => /[0-9]/.test(v) },
  { label: 'One special character', test: (v) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(v) },
]

// ── PasswordChecklist ─────────────────────────────────────────

export function PasswordChecklist({ password }: { password: string }) {
  if (!password) return null

  return (
    <ul className="mt-2 flex flex-col gap-1 rounded-xl bg-primary-50 p-3" aria-live="polite">
      {RULES.map(({ label, test }) => {
        const met = test(password)
        return (
          <li
            key={label}
            className={cn(
              'flex items-center gap-1.5 text-xs transition-colors',
              met ? 'text-primary-700 font-medium' : 'text-muted-foreground',
            )}
          >
            {met ? (
              <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <X className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            {label}
          </li>
        )
      })}
    </ul>
  )
}
