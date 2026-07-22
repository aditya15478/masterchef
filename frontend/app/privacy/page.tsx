import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Privacy Policy | ChefOnDemand',
  description: 'How ChefOnDemand collects, uses, and protects your data.',
}

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>

      <h1 className="mt-8 text-3xl font-bold tracking-tight text-foreground">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {new Date().getFullYear()}</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-foreground">
        <p>
          ChefOnDemand (&quot;we&quot;, &quot;us&quot;) is committed to protecting the privacy of
          our users and chefs. This page summarizes the data we collect and how it&apos;s used
          while our full legal policy is being finalized.
        </p>
        <p>
          We collect account information (name, email, phone), booking details, and payment
          metadata necessary to operate the marketplace. We do not sell personal data to third
          parties. Payment card details are handled directly by our payment processors
          (Razorpay/Stripe) and are never stored on our servers.
        </p>
        <p>
          For any privacy questions or data requests, please contact us at{' '}
          <a href="mailto:support@chefondemand.in" className="text-primary hover:underline">
            support@chefondemand.in
          </a>
          .
        </p>
      </div>
    </div>
  )
}
