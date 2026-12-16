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
  Flame,
  BadgeCheck,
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

const CHEF_HIGHLIGHTS = [
  { name: 'Chef Arjun', specialty: 'Continental & Tasting Menus', city: 'Mumbai', rating: '4.9' },
  { name: 'Chef Rohan', specialty: 'Live Cooking Stations', city: 'Bangalore', rating: '4.9' },
  { name: 'Chef Meera', specialty: 'South Indian & Kerala', city: 'Chennai', rating: '5.0' },
  { name: 'Chef Imran', specialty: 'Mughlai & Awadhi', city: 'Delhi', rating: '4.8' },
]

const TESTIMONIALS = [
  {
    name: 'Priya Sharma',
    location: 'Mumbai',
    rating: 5,
    text: 'Hired Chef Arjun for my parents’ anniversary dinner. He cooked a 7-course continental menu and my mother said it was better than any restaurant she had been to. Absolutely brilliant.',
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

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

const BTN_PRIMARY = `inline-flex items-center justify-center gap-2 rounded-full bg-primary-700 font-semibold text-white shadow-card-md transition-all hover:-translate-y-0.5 hover:bg-primary-800 hover:shadow-card-lg ${FOCUS}`
const BTN_OUTLINE = `inline-flex items-center justify-center gap-2 rounded-full border border-primary-200 bg-card font-semibold text-primary-800 shadow-card transition-all hover:-translate-y-0.5 hover:bg-primary-50 hover:shadow-card-md ${FOCUS}`

// ─── Components ───────────────────────────────────────────────────────────────

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const links = [
    { href: '#how-it-works', label: 'How it works' },
    { href: '#features', label: 'Features' },
    { href: '/chefs', label: 'Browse Chefs' },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-card/90 backdrop-blur-md">
      <div className="page-container flex h-16 items-center justify-between">
        <Link href="/" className={`flex items-center gap-2 rounded-lg ${FOCUS}`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-700 shadow-glow">
            <ChefHat className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <span className="text-base font-extrabold tracking-tight text-foreground">
            Chef<span className="text-primary-700">OnDemand</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 text-sm font-medium text-muted-foreground md:flex">
          {links.map(({ href, label }) => (
            <Link
              key={label}
              href={href}
              className="rounded-full px-4 py-2 transition-colors hover:bg-primary-50 hover:text-primary-800"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden rounded-full px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-primary-50 hover:text-primary-800 md:block"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className={`hidden h-10 px-5 text-sm md:inline-flex ${BTN_PRIMARY}`}
          >
            Get started
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-primary-50 md:hidden ${FOCUS}`}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="animate-fade-in border-t border-border bg-card px-4 py-4 shadow-card-lg md:hidden">
          <nav className="flex flex-col gap-1 text-sm font-medium text-foreground">
            {[...links, { href: '/login', label: 'Log in' }].map(({ href, label }) => (
              <Link
                key={label}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 transition-colors hover:bg-primary-50 hover:text-primary-800"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 border-t border-border pt-3">
            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className={`h-11 w-full px-4 text-sm ${BTN_PRIMARY}`}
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

function SectionHeader({
  eyebrow,
  title,
  subtitle,
  center = false,
}: {
  eyebrow: string
  title: string
  subtitle?: string
  center?: boolean
}) {
  return (
    <div className={`mb-12 max-w-xl ${center ? 'mx-auto text-center' : ''}`}>
      <p className="eyebrow mb-3">{eyebrow}</p>
      <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">{subtitle}</p>
      )}
    </div>
  )
}

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
      <div className="absolute inset-0 -z-10 translate-x-2 translate-y-2 rounded-[2.5rem] bg-primary-100 sm:translate-x-6 sm:translate-y-6" />
      <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 p-8 shadow-card-xl sm:p-10">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-primary-500/30" />
        <div className="relative flex min-h-[320px] flex-col items-center justify-center text-center text-white sm:min-h-[400px]">
          <span className="flex h-24 w-24 items-center justify-center rounded-full bg-white/15 ring-8 ring-white/10">
            <ChefHat className="h-12 w-12" />
          </span>
          <p className="mt-6 text-2xl font-extrabold">Your table, our chef</p>
          <p className="mt-2 max-w-[16rem] text-sm text-primary-100">
            Menus planned, groceries sourced, kitchen left spotless.
          </p>
        </div>
      </div>

      {/* Floating cards */}
      <div className="absolute left-2 top-6 flex animate-slide-up items-center gap-3 rounded-2xl bg-card p-2.5 pr-4 shadow-card-lg sm:-left-8 sm:top-10 sm:p-3 sm:pr-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-primary-700 sm:h-10 sm:w-10">
          <BadgeCheck className="h-5 w-5" />
        </span>
        <span>
          <span className="block text-xs font-bold text-foreground sm:text-sm">Verified chef</span>
          <span className="block text-[11px] text-muted-foreground sm:text-xs">Background checked</span>
        </span>
      </div>
      <div className="absolute bottom-6 right-2 flex items-center gap-3 rounded-2xl bg-card p-2.5 pr-4 shadow-card-lg sm:-right-6 sm:bottom-10 sm:p-3 sm:pr-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-primary-700 sm:h-10 sm:w-10">
          <Star className="h-5 w-5 fill-current" />
        </span>
        <span>
          <span className="block text-xs font-bold text-foreground sm:text-sm">4.9 average</span>
          <span className="block text-[11px] text-muted-foreground sm:text-xs">2,400+ bookings</span>
        </span>
      </div>
    </div>
  )
}

function HeroSection() {
  return (
    <section className="surface-hero relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-20">
      <div aria-hidden="true" className="bg-dots pointer-events-none absolute inset-0 opacity-40" />
      <div className="page-container relative">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] xl:gap-16">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary-800">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Professional home dining
            </div>

            <h1 className="mb-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Restaurant-quality meals,{' '}
              <span className="gradient-text">cooked in your kitchen</span>
            </h1>

            <p className="mb-9 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              Book a verified chef who arrives at your home, cooks your custom menu, and leaves
              your kitchen spotless. From weeknight dinners to milestone celebrations.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className={`min-h-[48px] px-8 py-3.5 text-base ${BTN_PRIMARY}`}>
                Book a chef
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/register?role=CHEF" className={`min-h-[48px] px-8 py-3.5 text-base ${BTN_OUTLINE}`}>
                <ChefHat className="h-4 w-4 text-primary-700" aria-hidden="true" />
                Join as a chef
              </Link>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
              {['No subscription fees', 'Pay only when you book', 'Verified chefs only'].map(
                (t) => (
                  <li key={t} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-primary-600" aria-hidden="true" />
                    {t}
                  </li>
                ),
              )}
            </ul>
          </div>

          <HeroVisual />
        </div>

        {/* Stats strip */}
        <div className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STATS.map(({ value, label }) => (
            <div
              key={label}
              className="rounded-2xl border border-border bg-card px-5 py-5 text-center shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-lg"
            >
              <p className="tabular-nums text-3xl font-extrabold tracking-tight text-primary-700">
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
    <section id="features" className="bg-background py-20 sm:py-24">
      <div className="page-container">
        <SectionHeader
          eyebrow="Why ChefOnDemand"
          title="Every detail handled, every time"
          subtitle="We built the platform so you can focus on enjoying the food, not coordinating logistics."
        />

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group rounded-3xl border border-border bg-card p-6 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-lg"
            >
              <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-700 transition-colors group-hover:bg-primary-700 group-hover:text-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mb-2 text-base font-bold text-foreground">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CuisinesSection() {
  return (
    <section className="surface-mint py-20 sm:py-24">
      <div className="page-container">
        <SectionHeader
          eyebrow="Cuisines"
          title="Whatever you are craving"
          subtitle="Twelve regional and international cuisines, cooked by chefs who specialise in them."
          center
        />
        <div className="flex flex-wrap justify-center gap-3">
          {CUISINES.map((cuisine) => (
            <span
              key={cuisine}
              className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-card px-5 py-2.5 text-sm font-semibold text-primary-800 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-md"
            >
              <Flame className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
              {cuisine}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-background py-20 sm:py-24">
      <div className="page-container">
        <SectionHeader
          eyebrow="How it works"
          title="A chef at your table in three steps"
        />

        <div className="relative grid gap-6 sm:grid-cols-3">
          {STEPS.map(({ step, detail }, idx) => (
            <div
              key={step}
              className="relative rounded-3xl bg-muted p-7 transition-all hover:-translate-y-0.5 hover:shadow-card-lg"
            >
              <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-700 text-sm font-bold tabular-nums text-white shadow-glow">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <h3 className="mb-2 text-lg font-bold text-foreground">{step}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function ChefsSection() {
  return (
    <section className="bg-background pb-20 sm:pb-24">
      <div className="page-container">
        <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow mb-3">Chef highlights</p>
            <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Meet some of our chefs
            </h2>
          </div>
          <Link
            href="/chefs"
            className={`inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-primary-700 hover:text-primary-900 ${FOCUS}`}
          >
            Browse all chefs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CHEF_HIGHLIGHTS.map(({ name, specialty, city, rating }) => (
            <div
              key={name}
              className="overflow-hidden rounded-3xl border border-border bg-card shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-lg"
            >
              <div className="flex h-32 items-center justify-center bg-gradient-to-br from-primary-100 to-primary-50">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-700 text-white shadow-glow">
                  <ChefHat className="h-8 w-8" aria-hidden="true" />
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-foreground">{name}</h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-800">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                    {rating}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{specialty}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                  {city}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function TestimonialsSection() {
  return (
    <section className="surface-mint py-20 sm:py-24">
      <div className="page-container">
        <SectionHeader eyebrow="Guest stories" title="What our guests say" center />

        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map(({ name, location, rating, text }) => (
            <figure
              key={name}
              className="flex flex-col rounded-3xl border border-border bg-card p-7 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-lg"
            >
              <div className="mb-4 flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
                {Array.from({ length: rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                ))}
              </div>

              <blockquote className="flex-1 text-sm leading-relaxed text-foreground">
                {text}
              </blockquote>

              <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-800">
                  {name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-foreground">{name}</p>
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
    <section className="bg-background py-20 sm:py-24">
      <div className="page-container">
        <div className="overflow-hidden rounded-3xl border border-primary-100 bg-muted shadow-card-md">
          <div className="grid lg:grid-cols-2">
            <div className="p-7 sm:p-10 lg:p-14">
              <p className="eyebrow mb-3">For chefs</p>
              <h2 className="mb-4 text-3xl font-extrabold leading-tight tracking-tight text-foreground">
                Grow your culinary career on your own schedule
              </h2>
              <p className="mb-8 text-base leading-relaxed text-muted-foreground">
                Set your availability, define your specialties, and accept only the bookings that
                work for you. ChefOnDemand handles payments, scheduling, and client communication —
                you cook.
              </p>

              <ul className="mb-10 space-y-3">
                {[
                  'Keep up to 85% of every booking fee',
                  'Set your own pricing and availability',
                  'Build your public profile and rating',
                  'In-app chat with every client',
                ].map((benefit) => (
                  <li key={benefit} className="flex items-center gap-3 text-sm text-foreground">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
                    {benefit}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-3">
                <Link href="/register?role=CHEF" className={`h-11 px-6 text-sm ${BTN_PRIMARY}`}>
                  Apply as a chef
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="#how-it-works" className={`h-11 px-6 text-sm ${BTN_OUTLINE}`}>
                  Learn more
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-center gap-6 bg-primary-700 p-7 text-white sm:p-10 lg:p-14">
              <div>
                <p className="tabular-nums text-4xl font-extrabold">₹45,000+</p>
                <p className="mt-1 text-sm text-primary-100">
                  Average monthly earnings for active chefs
                </p>
              </div>
              <div className="h-px bg-white/20" />
              <div>
                <p className="tabular-nums text-4xl font-extrabold">340+</p>
                <p className="mt-1 text-sm text-primary-100">
                  Chefs already earning on the platform
                </p>
              </div>
              <div className="h-px bg-white/20" />
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 shrink-0 text-primary-200" aria-hidden="true" />
                <p className="text-sm leading-relaxed text-primary-100">
                  Chefs in Delhi, Mumbai, Bangalore, Hyderabad, Pune, Chennai and 12 more cities
                  are booking daily.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function FinalCTASection() {
  return (
    <section className="bg-primary-700 py-16 text-white sm:py-20">
      <div className="page-container flex flex-col items-center gap-6 text-center">
        <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Ready to book your first chef?
        </h2>
        <p className="max-w-xl text-base text-primary-100">
          Join 2,400+ households already using ChefOnDemand.
        </p>
        <Link
          href="/register"
          className="inline-flex h-12 items-center gap-2 rounded-full bg-card px-8 text-base font-semibold text-primary-800 shadow-card-lg transition-all hover:-translate-y-0.5 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-700"
        >
          Get started — it&apos;s free
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}

function Footer() {
  const linkCls = 'transition-colors hover:text-primary-700'
  const headCls = 'mb-4 text-xs font-semibold uppercase tracking-widest text-foreground'
  const socialCls = `flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 ${FOCUS}`

  return (
    <footer className="border-t border-border bg-card">
      <div className="page-container py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-700">
                <ChefHat className="h-4 w-4 text-white" aria-hidden="true" />
              </span>
              <span className="text-sm font-extrabold text-foreground">
                Chef<span className="text-primary-700">OnDemand</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              India&apos;s premier marketplace for booking professional chefs at home.
            </p>
            <div className="mt-5 flex gap-3">
              <a
                href="https://instagram.com"
                aria-label="Instagram"
                className={socialCls}
                target="_blank"
                rel="noreferrer"
              >
                <Instagram className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="https://twitter.com"
                aria-label="Twitter / X"
                className={socialCls}
                target="_blank"
                rel="noreferrer"
              >
                <Twitter className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div>
            <p className={headCls}>Platform</p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {[
                { label: 'Browse chefs', href: '/chefs' },
                { label: 'Post a request', href: '/requests/new' },
                { label: 'How it works', href: '#how-it-works' },
                { label: 'Pricing', href: '#how-it-works' },
              ].map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className={linkCls}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className={headCls}>For chefs</p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {[
                { label: 'Apply to join', href: '/register?role=CHEF' },
                { label: 'Chef FAQ', href: '#how-it-works' },
                { label: 'Earnings guide', href: '#how-it-works' },
                { label: 'Chef dashboard', href: '/dashboard' },
              ].map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className={linkCls}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className={headCls}>Contact</p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
                <a href="mailto:support@chefondemand.in" className={linkCls}>
                  support@chefondemand.in
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
                <a href="tel:+918000000000" className={linkCls}>
                  +91 80000 00000
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} ChefOnDemand Technologies Pvt. Ltd. All rights
            reserved.
          </p>
          <div className="flex gap-5 text-xs text-muted-foreground">
            <Link href="/privacy" className={linkCls}>
              Privacy Policy
            </Link>
            <Link href="/terms" className={linkCls}>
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
        <CuisinesSection />
        <HowItWorksSection />
        <ChefsSection />
        <TestimonialsSection />
        <ChefCTASection />
        <FinalCTASection />
      </main>
      <Footer />
    </>
  )
}
