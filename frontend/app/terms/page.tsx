import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Terms of Service | ChefOnDemand',
  description: 'The terms governing use of the ChefOnDemand platform.',
}

export default function TermsOfServicePage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>

      <h1 className="mt-8 text-3xl font-bold tracking-tight text-foreground">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {new Date().getFullYear()}</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-foreground">
        <p>
          By creating an account or booking a chef through ChefOnDemand, you agree to use the
          platform lawfully and in good faith. This page summarizes our terms while the full
          legal agreement is being finalized.
        </p>
        <p>
          Bookings are arranged directly between customers and independent chefs listed on the
          platform. ChefOnDemand facilitates discovery, scheduling, and payment, and charges a
          platform commission on completed bookings. Cancellation and refund eligibility depends
          on the booking&apos;s status at the time of cancellation.
        </p>
        <p>
          For questions about these terms, please contact us at{' '}
          <a href="mailto:support@chefondemand.in" className="text-primary hover:underline">
            support@chefondemand.in
          </a>
          .
        </p>
      </div>
    </div>
  )
}
