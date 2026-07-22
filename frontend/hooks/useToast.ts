'use client'

// Re-export the canonical useToast hook and imperative toast() function
// from shadcn/ui's implementation in components/ui/use-toast.ts so that
// the rest of the app can import from a single, stable path.

export { useToast, toast } from '@/components/ui/use-toast'
