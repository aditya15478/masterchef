import type { Metadata } from 'next'
import Link from 'next/link'
import { ChefHat } from 'lucide-react'
import { ChefHeroPanel } from '@/components/auth/ChefHeroPanel'

export const metadata: Metadata = {
  title: {
    template: '%s | ChefOnDemand',
    default: 'ChefOnDemand',
  },
  description: 'Book professional chefs for home cooking experiences.',
}

const STATS = [
  { stat: '500+',     label: 'Verified Chefs'  },
  { stat: '4.9★',    label: 'Average Rating'   },
  { stat: '50,000+', label: 'Bookings'          },
  { stat: 'Same Day', label: 'Availability'     },
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-white">

      {/* ════════════════════════════════════════════════════════
          LEFT — Video fills the entire panel, text overlaid
          The video blends into the dark background via vignettes
          in ChefHeroPanel — no hard box border anywhere.
          ════════════════════════════════════════════════════════ */}
      <aside
        className="hidden lg:flex lg:w-[52%] xl:w-[56%] relative overflow-hidden flex-col"
        style={{ background: '#050e06' }}
      >
        {/* Full-panel video with integrated vignettes */}
        <ChefHeroPanel />

        {/* All text content sits above the video via z-10 */}
        <div className="relative z-10 flex flex-col h-full">

          {/* ── Logo — floats top-left over the faded top edge ── */}
          <div className="flex items-center gap-2.5 px-9 pt-8 shrink-0">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary"
              style={{ boxShadow: '0 0 18px rgba(22,163,74,0.5)' }}
            >
              <ChefHat className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">
              Chef<span style={{ color: '#4ade80' }}>OnDemand</span>
            </span>
          </div>

          {/* Spacer — video occupies the upper ~60% visually */}
          <div className="flex-1" />

          {/* ── Marketing text — sits over the bottom gradient ── */}
          <div className="px-9 pb-8 shrink-0">

            <h2 className="text-[1.35rem] font-extrabold leading-snug text-white">
              Restaurant-quality meals,{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #4ade80 0%, #34d399 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                in your kitchen.
              </span>
            </h2>

            {/* Stats strip */}
            <div className="mt-4 grid grid-cols-4 gap-2">
              {STATS.map(({ stat, label }) => (
                <div
                  key={label}
                  className="rounded-xl px-2.5 py-2.5 text-center"
                  style={{
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.09)',
                    backdropFilter: 'blur(6px)',
                    WebkitBackdropFilter: 'blur(6px)',
                  }}
                >
                  <p className="text-[0.9rem] font-bold leading-none text-white">{stat}</p>
                  <p
                    className="mt-1 text-[0.62rem] font-medium leading-tight"
                    style={{ color: 'rgba(255,255,255,0.52)' }}
                  >
                    {label}
                  </p>
                </div>
              ))}
            </div>

            {/* Footer */}
            <p className="mt-5 text-[10.5px]" style={{ color: 'rgba(255,255,255,0.2)' }}>
              &copy; {new Date().getFullYear()} ChefOnDemand. All rights reserved.
            </p>
          </div>
        </div>
      </aside>

      {/* RIGHT — form */}
      <main className="relative flex flex-1 flex-col items-center justify-center bg-gradient-to-b from-primary-50/60 to-white px-4 py-10 sm:px-10">
        <Link href="/" className="mb-8 flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-700">
            <ChefHat className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight text-foreground">ChefOnDemand</span>
        </Link>
        <div className="w-full max-w-md animate-fade-in rounded-3xl border border-border bg-white p-6 shadow-card-lg sm:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
