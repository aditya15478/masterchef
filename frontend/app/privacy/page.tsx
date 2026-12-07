import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Privacy Policy | ChefOnDemand',
  description: 'How ChefOnDemand collects, uses, and protects your data.',
}

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white"><div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>

      <p className="eyebrow mt-10">Legal</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-foreground">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {new Date().getFullYear()}</p>

      <div className="mt-8 space-y-5 rounded-3xl border border-border bg-white p-6 text-[15px] leading-relaxed text-foreground shadow-card sm:p-8">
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
    </div></div>
  )
}
