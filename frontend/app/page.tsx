'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  ChefHat,
  Star,
  Shield,
  Clock,
  MapPin,
  UtensilsCrossed,
  ArrowRight,
  CheckCircle2,
  Users,
  Sparkles,
  Phone,
  Mail,
  Instagram,
  Twitter,
  Menu,
  X,
} from 'lucide-react'

// ─── Static data ──────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Shield,
    title: 'Verified Professionals',
    description:
      'Every chef undergoes background checks, culinary credential verification, and a health certificate review before joining the platform.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Any Cuisine, Any Scale',
    description:
      'From an intimate dinner for two to a family gathering of forty — our chefs handle everything from Mughlai feasts to contemporary tasting menus.',
  },
  {
    icon: Clock,
    title: 'Book Same-Day',
    description:
      'Craving a home-cooked meal tonight? Browse available chefs, submit your request, and confirm a booking in under five minutes.',
  },
  {
    icon: MapPin,
    title: 'At Your Location',
    description:
      'Your kitchen, your home, your rules. The chef arrives with their tools and expertise — you just enjoy the experience.',
  },
] as const

const STEPS = [
  {
    step: 'Post your request',
    detail:
      'Describe the cuisine, number of guests, date, time, and your budget. Takes under two minutes.',
  },
  {
    step: 'Get matched',
    detail:
      'Verified chefs in your area review your request and send their proposals. You compare profiles, ratings, and pricing.',
  },
  {
    step: 'Enjoy the meal',
    detail:
      'Your chef arrives, cooks in your kitchen, and leaves it clean. Pay securely through the platform after the service.',
  },
] as const

const STATS = [
  { value: '2,400+', label: 'Bookings completed' },
  { value: '340+', label: 'Verified chefs' },
  { value: '4.9', label: 'Average rating' },
  { value: '18', label: 'Cities covered' },
] as const

const CUISINES = [
  'North Indian',
  'South Indian',
  'Continental',
  'Chinese',
  'Mediterranean',
  'Mughlai',
  'Italian',
  'Thai',
  'Japanese',
  'Rajasthani',
  'Kerala',
  'Bengali',
]

// ─── Components ───────────────────────────────────────────────────────────────

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  return (
    <header className="sticky top-0 z-50 w-full border-b border-brand-border bg-brand-ground/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 focus-visible:outline-primary-600"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-600">
            <ChefHat className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <span className="text-[15px] font-700 tracking-tight text-foreground">
            Chef<span className="text-primary-600">OnDemand</span>
          </span>
        </Link>

        {/* Nav links — desktop */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <Link
            href="#how-it-works"
            className="transition-colors hover:text-foreground"
          >
            How it works
          </Link>
          <Link
            href="#features"
            className="transition-colors hover:text-foreground"
          >
            Features
          </Link>
          <Link
            href="/chefs"
            className="transition-colors hover:text-foreground"
          >
            Browse Chefs
          </Link>
        </nav>

        {/* CTA — desktop */}
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:block md:block"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="hidden h-9 items-center gap-1.5 rounded-md bg-primary-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 md:inline-flex"
          >
            Get started
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          {/* Hamburger — mobile only */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-brand-border text-muted-foreground transition-colors hover:bg-brand-surface md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="border-t border-brand-border bg-card px-4 py-4 shadow-card md:hidden">
          <nav className="flex flex-col gap-1 text-sm font-medium text-muted-foreground">
            <Link
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-3 py-2.5 transition-colors hover:bg-brand-ground hover:text-foreground"
            >
              How it works
            </Link>
            <Link
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-3 py-2.5 transition-colors hover:bg-brand-ground hover:text-foreground"
            >
              Features
            </Link>
            <Link
              href="/chefs"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-3 py-2.5 transition-colors hover:bg-brand-ground hover:text-foreground"
            >
              Browse Chefs
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-3 py-2.5 transition-colors hover:bg-brand-ground hover:text-foreground"
            >
              Log in
            </Link>
          </nav>
          <div className="mt-3 border-t border-brand-border pt-3">
            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              Get started
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-brand-ground pb-20 pt-16 sm:pt-24">
      {/* Decorative warm gradient blob */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-primary-600/8 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-20 h-[400px] w-[400px] rounded-full bg-secondary-500/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          {/* Eyebrow */}
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-600/20 bg-primary-600/8 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary-700">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Professional home dining
          </div>

          {/* Headline */}
          <h1 className="mb-6 text-4xl font-800 leading-[1.12] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Restaurant-quality meals,{' '}
            <span className="gradient-text">cooked in your kitchen</span>
          </h1>

          {/* Sub-headline */}
          <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Book a verified chef who arrives at your home, cooks your custom
            menu, and leaves your kitchen spotless. From weeknight dinners to
            milestone celebrations.
          </p>

          {/* CTAs */}
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/register"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-8 text-base font-semibold text-white shadow-card-md transition-all hover:bg-primary-700 hover:shadow-card-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:w-auto"
            >
              Book a chef
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/register?role=CHEF"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-brand-border bg-card px-8 text-base font-medium text-foreground shadow-card transition-colors hover:bg-brand-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:w-auto"
            >
              <ChefHat className="h-4 w-4 text-primary-600" aria-hidden="true" />
              Join as a chef
            </Link>
          </div>

          {/* Social proof */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CheckCircle2
                className="h-4 w-4 text-primary-600"
                aria-hidden="true"
              />
              No subscription fees
            </div>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CheckCircle2
                className="h-4 w-4 text-primary-600"
                aria-hidden="true"
              />
              Pay only when you book
            </div>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CheckCircle2
                className="h-4 w-4 text-primary-600"
                aria-hidden="true"
              />
              Verified chefs only
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
          {STATS.map(({ value, label }) => (
            <div
              key={label}
              className="rounded-xl border border-brand-border bg-card px-5 py-5 text-center shadow-card"
            >
              <p className="tabular-nums text-2xl font-800 tracking-tight text-foreground">
                {value}
              </p>
              <p className="mt-1 text-[13px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function FeaturesSection() {
  return (
    <section id="features" className="bg-card py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="mb-14 max-w-lg">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary-600">
            Why ChefOnDemand
          </p>
          <h2 className="text-3xl font-800 tracking-tight text-foreground sm:text-4xl">
            Every detail handled, every time
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            We built the platform so you can focus on enjoying the food, not
            coordinating logistics.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group rounded-xl border border-brand-border bg-brand-ground p-6 transition-shadow hover:shadow-card-md"
            >
              <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600/10 text-primary-600 transition-colors group-hover:bg-primary-600 group-hover:text-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mb-2 text-[15px] font-700 text-foreground">
                {title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          ))}
        </div>

        {/* Cuisine tags */}
        <div className="mt-16 rounded-2xl border border-brand-border bg-brand-ground p-8">
          <p className="mb-5 text-sm font-semibold text-foreground">
            Cuisines on the platform
          </p>
          <div className="flex flex-wrap gap-2">
            {CUISINES.map((cuisine) => (
              <span
                key={cuisine}
                className="rounded-full border border-brand-border bg-card px-3.5 py-1.5 text-sm text-muted-foreground"
              >
                {cuisine}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="bg-brand-ground py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="mb-14 max-w-lg">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary-600">
            How it works
          </p>
          <h2 className="text-3xl font-800 tracking-tight text-foreground sm:text-4xl">
            A chef at your table in three steps
          </h2>
        </div>

        {/* Steps */}
        <div className="relative grid gap-8 sm:grid-cols-3">
          {/* Connector line — visible on sm+ */}
          <div
            aria-hidden="true"
            className="absolute left-0 right-0 top-6 hidden h-px bg-brand-border sm:block"
            style={{ left: '8%', right: '8%' }}
          />

          {STEPS.map(({ step, detail }, idx) => (
            <div key={step} className="relative">
              {/* Step badge */}
              <div className="relative mb-5 flex items-center gap-4">
                <span className="z-10 inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-brand-border bg-card text-sm font-700 tabular-nums text-primary-600 shadow-card">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>

              <h3 className="mb-2 text-lg font-700 text-foreground">{step}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {detail}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-14 flex flex-col items-start gap-4 rounded-2xl border border-primary-600/20 bg-primary-600/5 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lg font-700 text-foreground">
              Ready to book your first chef?
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Join 2,400+ households already using ChefOnDemand.
            </p>
          </div>
          <Link
            href="/register"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-primary-600 px-6 text-sm font-semibold text-white shadow-card-md transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            Get started — it&apos;s free
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}

function TestimonialsSection() {
  const testimonials = [
    {
      name: 'Priya Sharma',
      location: 'Mumbai',
      rating: 5,
      text: 'Hired Chef Arjun for my parents&apos; anniversary dinner. He cooked a 7-course continental menu and my mother said it was better than any restaurant she had been to. Absolutely brilliant.',
    },
    {
      name: 'Rahul Mehta',
      location: 'Delhi',
      rating: 5,
      text: 'We have a toddler with dietary restrictions and finding someone who could handle that was a nightmare. The chef we booked prepared the most beautiful South Indian spread while keeping everything allergen-safe.',
    },
    {
      name: 'Ananya Krishnan',
      location: 'Bangalore',
      rating: 5,
      text: 'Used this for a corporate lunch at my home office. 12 people, diverse preferences, live cooking station. Chef Rohan handled it perfectly. The team was genuinely impressed.',
    },
  ]

  return (
    <section className="bg-card py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-14 max-w-lg">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary-600">
            Guest stories
          </p>
          <h2 className="text-3xl font-800 tracking-tight text-foreground sm:text-4xl">
            What our guests say
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          {testimonials.map(({ name, location, rating, text }) => (
            <figure
              key={name}
              className="flex flex-col rounded-xl border border-brand-border bg-brand-ground p-6"
            >
              {/* Stars */}
              <div
                className="mb-4 flex gap-0.5"
                aria-label={`${rating} out of 5 stars`}
              >
                {Array.from({ length: rating }).map((_, i) => (
                  <Star
                    key={i}
                    className="h-4 w-4 fill-secondary-500 text-secondary-500"
                    aria-hidden="true"
                  />
                ))}
              </div>

              <blockquote className="flex-1 text-sm leading-relaxed text-foreground">
                {text}
              </blockquote>

              <figcaption className="mt-5 flex items-center gap-3 border-t border-brand-border pt-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600/15 text-xs font-700 text-primary-700">
                  {name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </div>
                <div>
                  <p className="text-[13px] font-600 text-foreground">{name}</p>
                  <p className="text-xs text-muted-foreground">{location}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

function ChefCTASection() {
  return (
    <section className="bg-brand-ground py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-2xl bg-zinc-900">
          <div className="grid lg:grid-cols-2">
            {/* Content */}
            <div className="p-6 sm:p-10 lg:p-14">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary-400">
                For chefs
              </p>
              <h2 className="mb-4 text-3xl font-800 leading-tight tracking-tight text-white">
                Grow your culinary career on your own schedule
              </h2>
              <p className="mb-8 text-base leading-relaxed text-white/70">
                Set your availability, define your specialties, and accept only
                the bookings that work for you. ChefOnDemand handles payments,
                scheduling, and client communication — you cook.
              </p>

              <ul className="mb-10 space-y-3">
                {[
                  'Keep up to 85% of every booking fee',
                  'Set your own pricing and availability',
                  'Build your public profile and rating',
                  'In-app chat with every client',
                ].map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-center gap-3 text-sm text-white/80"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-primary-500"
                      aria-hidden="true"
                    />
                    {benefit}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/register?role=CHEF"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary-600 px-6 text-sm font-semibold text-white shadow-card-md transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  Apply as a chef
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="#how-it-works"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/20 px-6 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Learn more
                </Link>
              </div>
            </div>

            {/* Stats panel */}
            <div className="flex flex-col justify-center gap-6 border-t border-white/10 p-6 sm:p-10 lg:border-l lg:border-t-0 lg:p-14">
              <div>
                <p className="tabular-nums text-4xl font-800 text-white">
                  ₹45,000+
                </p>
                <p className="mt-1 text-sm text-white/60">
                  Average monthly earnings for active chefs
                </p>
              </div>
              <div className="h-px bg-white/10" />
              <div>
                <p className="tabular-nums text-4xl font-800 text-white">
                  340+
                </p>
                <p className="mt-1 text-sm text-white/60">
                  Chefs already earning on the platform
                </p>
              </div>
              <div className="h-px bg-white/10" />
              <div className="flex items-start gap-3">
                <Users
                  className="mt-0.5 h-5 w-5 shrink-0 text-primary-400"
                  aria-hidden="true"
                />
                <p className="text-sm leading-relaxed text-white/60">
                  Chefs in Delhi, Mumbai, Bangalore, Hyderabad, Pune, Chennai
                  and 12 more cities are booking daily.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t border-brand-border bg-card">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-600">
                <ChefHat className="h-4 w-4 text-white" aria-hidden="true" />
              </span>
              <span className="text-sm font-700 text-foreground">
                Chef<span className="text-primary-600">OnDemand</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              India&apos;s premier marketplace for booking professional chefs at
              home.
            </p>
            <div className="mt-4 flex gap-3">
              <a
                href="https://instagram.com"
                aria-label="Instagram"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-brand-border text-muted-foreground transition-colors hover:border-primary-600/40 hover:text-primary-600"
                target="_blank"
                rel="noreferrer"
              >
                <Instagram className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="https://twitter.com"
                aria-label="Twitter / X"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-brand-border text-muted-foreground transition-colors hover:border-primary-600/40 hover:text-primary-600"
                target="_blank"
                rel="noreferrer"
              >
                <Twitter className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Platform */}
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-foreground">
              Platform
            </p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {[
                { label: 'Browse chefs', href: '/chefs' },
                { label: 'Post a request', href: '/requests/new' },
                { label: 'How it works', href: '#how-it-works' },
                { label: 'Pricing', href: '#how-it-works' },
              ].map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="transition-colors hover:text-foreground"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Chefs */}
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-foreground">
              For chefs
            </p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {[
                { label: 'Apply to join', href: '/register?role=CHEF' },
                { label: 'Chef FAQ', href: '#how-it-works' },
                { label: 'Earnings guide', href: '#how-it-works' },
                { label: 'Chef dashboard', href: '/dashboard' },
              ].map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="transition-colors hover:text-foreground"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-foreground">
              Contact
            </p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <a
                  href="mailto:support@chefondemand.in"
                  className="transition-colors hover:text-foreground"
                >
                  support@chefondemand.in
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <a
                  href="tel:+918000000000"
                  className="transition-colors hover:text-foreground"
                >
                  +91 80000 00000
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col gap-3 border-t border-brand-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} ChefOnDemand Technologies Pvt.
            Ltd. All rights reserved.
          </p>
          <div className="flex gap-5 text-xs text-muted-foreground">
            <Link
              href="/privacy"
              className="transition-colors hover:text-foreground"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-foreground"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <TestimonialsSection />
        <ChefCTASection />
      </main>
      <Footer />
    </>
  )
}
