'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { forgotPassword } from '@/services/auth.service'
import { useToast } from '@/components/ui/use-toast'

// ── Schema ────────────────────────────────────────────────────────────────────

const schema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
})

type FormValues = z.infer<typeof schema>

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ForgotPasswordPage() {
  const { toast } = useToast()
  const [submitted, setSubmitted] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: FormValues) {
    try {
      await forgotPassword({ email: values.email })
      setSubmittedEmail(values.email)
      setSubmitted(true)
    } catch {
      // We never reveal whether the email exists in the system.
      // Show the success state regardless to prevent user enumeration.
      setSubmittedEmail(values.email)
      setSubmitted(true)
    }
  }

  // ── Success state ─────────────────────────────────────────────────────────

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 ring-8 ring-primary-50">
          <MailCheck className="h-7 w-7 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Check your inbox
          </h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-xs mx-auto">
            If an account exists for{' '}
            <strong className="text-foreground font-medium">
              {submittedEmail}
            </strong>
            , you&apos;ll receive a password reset link shortly.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Didn&apos;t receive an email?{' '}
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="text-primary hover:underline focus-visible:underline focus-visible:outline-none font-medium"
          >
            Try again
          </button>
        </p>
        <Link
          href="/login"
          className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary-700 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      </div>
    )
  }

  // ── Form state ────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="eyebrow mb-2">Account recovery</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Reset your password
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Enter the email address on your account and we&apos;ll send you a
          reset link.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-describedby={errors.email ? 'email-error' : undefined}
            aria-invalid={!!errors.email}
            {...register('email')}
          />
          {errors.email && (
            <p
              id="email-error"
              className="text-xs text-destructive"
              role="alert"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Sending link…
            </>
          ) : (
            'Send reset link'
          )}
        </Button>
      </form>

      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary-700 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to sign in
      </Link>
    </div>
  )
}
