'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  ChefHat,
  Users,
  UtensilsCrossed,
  Clock,
  IndianRupee,
  Plus,
  X,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { useAuthStore } from '@/store/auth.store'
import { createRequest } from '@/services/request.service'
import { createDirectBooking } from '@/services/booking.service'
import { PaymentMethodPicker } from '@/components/payments/PaymentMethodPicker'
import { useToast } from '@/components/ui/use-toast'
import { cn, getErrorMessage } from '@/lib/utils'

// ── Types ──────────────────────────────────────────────────────────────────────

type MealType = 'breakfast' | 'lunch' | 'dinner'
type PeopleCount = '1-2' | '3-4' | '5-6' | '7+'

interface WizardState {
  mealType: MealType | null
  peopleCount: PeopleCount | null
  cuisine: string | null
  selectedDishes: string[]
  isCustomDish: boolean
  customDishName: string
  customDishDescription: string
  customInstructions: string
  date: string
  timeSlot: string | null
}

const INITIAL_STATE: WizardState = {
  mealType: null,
  peopleCount: null,
  cuisine: null,
  selectedDishes: [],
  isCustomDish: false,
  customDishName: '',
  customDishDescription: '',
  customInstructions: '',
  date: '',
  timeSlot: null,
}

// ── Static data ────────────────────────────────────────────────────────────────

const MEAL_OPTIONS: { id: MealType; label: string; emoji: string; time: string }[] = [
  { id: 'breakfast', label: 'Breakfast', emoji: '🌅', time: '7 AM – 11 AM' },
  { id: 'lunch', label: 'Lunch', emoji: '☀️', time: '12 PM – 3 PM' },
  { id: 'dinner', label: 'Dinner', emoji: '🌙', time: '7 PM – 10 PM' },
]

const PEOPLE_OPTIONS: { id: PeopleCount; label: string; sub: string }[] = [
  { id: '1-2', label: '1–2 People', sub: 'Just you or a plus-one' },
  { id: '3-4', label: '3–4 People', sub: 'Small family or friends' },
  { id: '5-6', label: '5–6 People', sub: 'Medium gathering' },
  { id: '7+', label: '7+ People', sub: 'Large party / event' },
]

const CUISINES = [
  { id: 'Indian', emoji: '🇮🇳', label: 'Indian' },
  { id: 'Chinese', emoji: '🥢', label: 'Chinese' },
  { id: 'Continental', emoji: '🍽️', label: 'Continental' },
  { id: 'Italian', emoji: '🍕', label: 'Italian' },
  { id: 'Thai', emoji: '🌶️', label: 'Thai' },
  { id: 'Mexican', emoji: '🌮', label: 'Mexican' },
  { id: 'Japanese', emoji: '🍣', label: 'Japanese' },
  { id: 'Middle Eastern', emoji: '🧆', label: 'Middle Eastern' },
]

const DISHES_BY_CUISINE: Record<string, { category: string; items: string[] }[]> = {
  Indian: [
    { category: 'North Indian', items: ['Butter Chicken', 'Dal Makhani', 'Shahi Paneer', 'Palak Paneer', 'Rajma Chawal', 'Chole Bhature', 'Kadai Paneer', 'Aloo Gobi'] },
    { category: 'Breakfast', items: ['Poha', 'Upma', 'Aloo Paratha', 'Medu Vada', 'Besan Chilla', 'Chole Puri'] },
    { category: 'Biryani & Rice', items: ['Chicken Biryani', 'Veg Biryani', 'Mutton Biryani', 'Pulao', 'Jeera Rice'] },
    { category: 'South Indian', items: ['Masala Dosa', 'Idli Sambar', 'Uttapam', 'Rasam', 'Chettinad Chicken'] },
    { category: 'Street Food', items: ['Pani Puri', 'Bhel Puri', 'Samosa', 'Vada Pav', 'Pav Bhaji', 'Chaat', 'Aloo Tikki', 'Kachori'] },
    { category: 'Breads', items: ['Butter Naan', 'Laccha Paratha', 'Puri', 'Missi Roti'] },
  ],
  Chinese: [
    { category: 'Rice & Noodles', items: ['Fried Rice', 'Hakka Noodles', 'Schezwan Noodles', 'Chow Mein', 'Lo Mein'] },
    { category: 'Starters', items: ['Manchurian (Dry)', 'Manchurian (Gravy)', 'Chilli Chicken', 'Spring Rolls', 'Steamed Momos', 'Fried Momos', 'Crispy Corn', 'Veg Dim Sum'] },
    { category: 'Breakfast', items: ['Congee'] },
    { category: 'Mains', items: ['Sweet & Sour Chicken', 'Kung Pao', 'Black Bean Stir Fry', 'Tofu in Garlic Sauce'] },
  ],
  Continental: [
    { category: 'Mains', items: ['Grilled Chicken', 'Mushroom Risotto', 'Baked Salmon', 'Beef Steak', 'Lamb Chops'] },
    { category: 'Pasta', items: ['Pasta Carbonara', 'Penne Arrabiata', 'Fettuccine Alfredo', 'Lasagna'] },
    { category: 'Breakfast', items: ['Pancakes', 'French Toast', 'Omelette', 'Avocado Toast', 'Eggs Benedict'] },
    { category: 'Starters & Sides', items: ['Caesar Salad', 'French Onion Soup', 'Garlic Bread', 'Roasted Vegetables', 'Mashed Potato'] },
  ],
  Italian: [
    { category: 'Pizza', items: ['Margherita', 'Pepperoni', 'Four Cheese', 'Pesto Chicken', 'Veggie Supreme', 'Farmhouse'] },
    { category: 'Pasta', items: ['Spaghetti Aglio e Olio', 'Penne Arrabiata', 'Pasta Carbonara', 'Fettuccine Alfredo', 'Lasagna'] },
    { category: 'Others', items: ['Bruschetta', 'Minestrone Soup', 'Risotto Primavera', 'Tiramisu', 'Frittata'] },
  ],
  Thai: [
    { category: 'Curries', items: ['Green Curry', 'Red Curry', 'Massaman Curry', 'Yellow Curry'] },
    { category: 'Noodles & Rice', items: ['Pad Thai', 'Pad See Ew', 'Thai Fried Rice', 'Glass Noodle Salad'] },
    { category: 'Soups', items: ['Tom Yum Soup', 'Tom Kha Gai'] },
    { category: 'Breakfast', items: ['Thai Omelette', 'Khao Tom (Rice Soup)'] },
  ],
  Mexican: [
    { category: 'Mains', items: ['Chicken Tacos', 'Veg Tacos', 'Burrito Bowl', 'Enchiladas', 'Quesadilla', 'Fajitas'] },
    { category: 'Sides', items: ['Guacamole', 'Salsa', 'Mexican Rice', 'Refried Beans'] },
    { category: 'Breakfast', items: ['Breakfast Burrito', 'Huevos Rancheros'] },
  ],
  Japanese: [
    { category: 'Sushi & Rolls', items: ['California Roll', 'Dragon Roll', 'Salmon Nigiri', 'Tuna Maki'] },
    { category: 'Mains', items: ['Ramen', 'Udon', 'Teriyaki Chicken', 'Katsu Curry', 'Gyoza'] },
    { category: 'Breakfast', items: ['Tamagoyaki', 'Miso Soup', 'Onigiri'] },
  ],
  'Middle Eastern': [
    { category: 'Mains', items: ['Hummus & Pita', 'Falafel', 'Shawarma', 'Kebabs', 'Kofta'] },
    { category: 'Rice', items: ['Mandi Rice', 'Kabsa', 'Biryani (Arabic style)'] },
    { category: 'Breakfast', items: ['Shakshuka', 'Labneh & Pita'] },
  ],
}

// ── Which dishes suit which meal ───────────────────────────────────────────────

/** Eaten only at breakfast — hidden for lunch / dinner. */
const BREAKFAST_ONLY = new Set([
  'Poha', 'Upma', 'Aloo Paratha', 'Medu Vada', 'Besan Chilla', 'Chole Puri', 'Congee',
  'Pancakes', 'French Toast', 'Omelette', 'Avocado Toast', 'Eggs Benedict', 'Frittata',
  'Thai Omelette', 'Khao Tom (Rice Soup)', 'Breakfast Burrito', 'Huevos Rancheros',
  'Tamagoyaki', 'Miso Soup', 'Onigiri', 'Shakshuka', 'Labneh & Pita',
])

/** Light dishes that also work in the morning (on top of BREAKFAST_ONLY). */
const BREAKFAST_FRIENDLY = new Set([
  'Masala Dosa', 'Idli Sambar', 'Uttapam', 'Laccha Paratha', 'Puri', 'Missi Roti',
  'Samosa', 'Kachori', 'Vada Pav', 'Pav Bhaji', 'Aloo Tikki',
  'Steamed Momos', 'Fried Momos', 'Spring Rolls', 'Veg Dim Sum',
  'Garlic Bread', 'Bruschetta', 'Quesadilla', 'Hummus & Pita', 'Falafel',
])

function dishSuitsMeal(dish: string, meal: MealType | null): boolean {
  if (meal === 'breakfast') return BREAKFAST_ONLY.has(dish) || BREAKFAST_FRIENDLY.has(dish)
  if (meal === 'lunch' || meal === 'dinner') return !BREAKFAST_ONLY.has(dish)
  return true
}

/** Dish categories for a cuisine, trimmed to what people eat at this meal. */
function dishesFor(cuisine: string | null, meal: MealType | null) {
  if (!cuisine) return []
  return (DISHES_BY_CUISINE[cuisine] ?? [])
    .map((c) => ({ ...c, items: c.items.filter((d) => dishSuitsMeal(d, meal)) }))
    .filter((c) => c.items.length > 0)
}

// ── Pricing ────────────────────────────────────────────────────────────────────
// Chef labour only (the customer supplies the ingredients), priced to beat what the
// same dish costs from a restaurant or a delivery app.

/** Chef fee (₹) for one standard dish cooked for 1–2 people */
const CUISINE_BASE_RATE: Record<string, number> = {
  Indian: 79, Chinese: 89, Continental: 119,
  Italian: 129, Thai: 99, Mexican: 99,
  Japanese: 149, 'Middle Eastern': 109,
}

const MEAL_MULTIPLIER: Record<MealType, number> = {
  breakfast: 0.85, lunch: 1.0, dinner: 1.1,
}

const PEOPLE_NUM: Record<PeopleCount, number> = {
  '1-2': 2, '3-4': 4, '5-6': 6, '7+': 9,
}

/** Multiplier on the 1–2 person fee — extra portions cost much less than a new dish */
const PEOPLE_SCALE: Record<PeopleCount, number> = {
  '1-2': 1.0, '3-4': 1.6, '5-6': 2.2, '7+': 3.0,
}

/** How much effort a dish takes relative to a standard main course (1.0). */
const LIGHT_CATEGORIES = new Set([
  'Street Food', 'Breads', 'Breakfast', 'Sides', 'Soups', 'Starters', 'Starters & Sides', 'Others', 'Rice & Noodles', 'Rice',
])
const LIGHT_DISHES = new Set(['Pulao', 'Jeera Rice', 'Rasam', 'Aloo Gobi', 'Idli Sambar', 'Masala Dosa', 'Uttapam'])
const PREMIUM_DISHES = new Set([
  'Mutton Biryani', 'Chicken Biryani', 'Beef Steak', 'Lamb Chops', 'Baked Salmon', 'Lasagna',
  'Dragon Roll', 'Salmon Nigiri', 'Tuna Maki', 'California Roll', 'Kebabs', 'Kabsa', 'Mandi Rice',
  'Biryani (Arabic style)', 'Chettinad Chicken', 'Mushroom Risotto', 'Katsu Curry', 'Fajitas', 'Tiramisu',
])

function dishWeight(cuisine: string, dish: string): number {
  if (PREMIUM_DISHES.has(dish)) return 1.5
  if (LIGHT_DISHES.has(dish)) return 0.7
  const cat = (DISHES_BY_CUISINE[cuisine] ?? []).find((c) => c.items.includes(dish))
  if (cat && LIGHT_CATEGORIES.has(cat.category)) return 0.7
  return 1.0
}

const MIN_CHEF_FEE = 59
const TRAVEL_FEE = 39
const PLATFORM_FEE_RATE = 0.08
const GST_RATE = 0.05

interface PriceBreakdown {
  chefFee: number
  travelFee: number
  convenienceFee: number
  platformFee: number
  gst: number
  total: number
}

function calcPrice(s: WizardState): PriceBreakdown {
  const cuisine = s.cuisine ?? 'Indian'
  const mealType = s.mealType ?? 'lunch'
  const peopleCount = s.peopleCount ?? '1-2'

  const base = CUISINE_BASE_RATE[cuisine] ?? 99
  const mealMul = MEAL_MULTIPLIER[mealType]
  const groupScale = PEOPLE_SCALE[peopleCount]

  // Each dish has its own effort weight. The hardest dish counts in full and every
  // extra dish (same visit, same kitchen) at 50%.
  const weights = s.isCustomDish
    ? [1.1]
    : s.selectedDishes.map((d) => dishWeight(cuisine, d)).sort((a, b) => b - a)
  const dishFactor = weights.length
    ? weights.reduce((sum, w, i) => sum + (i === 0 ? w : w * 0.5), 0)
    : 1

  const chefFee = Math.max(MIN_CHEF_FEE, Math.round(base * dishFactor * groupScale * mealMul))
  const travelFee = TRAVEL_FEE
  const subtotal = chefFee + travelFee
  const platformFee = Math.round(subtotal * PLATFORM_FEE_RATE)
  const gst = Math.round((subtotal + platformFee) * GST_RATE)
  const total = subtotal + platformFee + gst

  return { chefFee, travelFee, convenienceFee: 0, platformFee, gst, total }
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

// ── Step config ────────────────────────────────────────────────────────────────

const STEPS = [
  { num: 1, label: 'Meal' },
  { num: 2, label: 'People' },
  { num: 3, label: 'Dish' },
  { num: 4, label: 'Time' },
  { num: 5, label: 'Review' },
]

// ── Progress bar ──────────────────────────────────────────────────────────────

function StepProgress({ current }: { current: number }) {
  return (
    <nav aria-label="Booking progress" className="w-full">
      <div className="mb-3 flex items-center justify-between sm:hidden">
        <span className="text-xs font-medium text-muted-foreground">Step {current} of {STEPS.length}</span>
        <span className="text-sm font-semibold text-primary">{STEPS[current - 1].label}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-primary-100 sm:hidden" aria-hidden="true">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${(current / STEPS.length) * 100}%` }}
        />
      </div>
      <ol className="hidden items-start sm:flex">
        {STEPS.map((s, i) => (
          <li key={s.num} className="flex flex-1 items-start last:flex-none" aria-current={s.num === current ? 'step' : undefined}>
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-all',
                  s.num < current
                    ? 'bg-primary text-white shadow-card'
                    : s.num === current
                    ? 'bg-primary text-white shadow-glow ring-4 ring-primary-100'
                    : 'border-2 border-border bg-card text-muted-foreground',
                )}
              >
                {s.num < current ? <Check className="h-4 w-4" aria-hidden="true" /> : s.num}
              </div>
              <span
                className={cn(
                  'text-xs font-medium',
                  s.num <= current ? 'text-primary-800' : 'text-muted-foreground',
                )}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  'mx-2 mt-5 h-1 flex-1 rounded-full transition-colors',
                  s.num < current ? 'bg-primary' : 'bg-primary-100',
                )}
              />
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

// Selected-state check badge for option tiles (presentational)
function SelectedCheck() {
  return (
    <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white shadow-card">
      <Check className="h-3 w-3" aria-hidden="true" />
    </span>
  )
}

const TILE_BASE =
  'relative rounded-2xl border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-card-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const TILE_ON = 'border-primary bg-primary-50 shadow-card-md ring-2 ring-primary'
const TILE_OFF = 'border-border'

// ── Step 1: Meal type (auto-advance) ──────────────────────────────────────────

function StepMeal({
  state,
  set,
  onAdvance,
}: {
  state: WizardState
  set: (p: Partial<WizardState>) => void
  onAdvance: () => void
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">What type of meal?</h2>
        <p className="mt-1 text-sm text-muted-foreground">Tell us when you'd like the chef to cook.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {MEAL_OPTIONS.map((m) => (
          <button
            key={m.id}
            onClick={() => { set({ mealType: m.id }); onAdvance() }}
            aria-pressed={state.mealType === m.id}
            className={cn(
              TILE_BASE,
              'flex flex-col items-center gap-3 p-6 text-center',
              state.mealType === m.id ? TILE_ON : TILE_OFF,
            )}
          >
            {state.mealType === m.id && <SelectedCheck />}
            <span className="text-5xl" aria-hidden="true">{m.emoji}</span>
            <span className="text-lg font-semibold text-foreground">{m.label}</span>
            <span className="text-xs text-muted-foreground">{m.time}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Step 2: People count (auto-advance) ───────────────────────────────────────

function StepPeople({
  state,
  set,
  onAdvance,
}: {
  state: WizardState
  set: (p: Partial<WizardState>) => void
  onAdvance: () => void
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">How many people?</h2>
        <p className="mt-1 text-sm text-muted-foreground">The chef will prepare enough food for everyone.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {PEOPLE_OPTIONS.map((p) => (
          <button
            key={p.id}
            onClick={() => { set({ peopleCount: p.id }); onAdvance() }}
            aria-pressed={state.peopleCount === p.id}
            className={cn(
              TILE_BASE,
              'flex flex-col gap-2 p-4 text-left sm:p-5',
              state.peopleCount === p.id ? TILE_ON : TILE_OFF,
            )}
          >
            {state.peopleCount === p.id && <SelectedCheck />}
            <div className="flex items-center gap-2">
              <Users aria-hidden="true" className={cn('h-5 w-5', state.peopleCount === p.id ? 'text-primary' : 'text-muted-foreground')} />
              <span className="text-base font-semibold text-foreground">{p.label}</span>
            </div>
            <span className="text-xs text-muted-foreground">{p.sub}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Step 3: Cuisine + Dish ────────────────────────────────────────────────────

function StepCuisineAndDish({ state, set }: { state: WizardState; set: (p: Partial<WizardState>) => void }) {
  const categories = dishesFor(state.cuisine, state.mealType)
  const availableCuisines = CUISINES.filter((c) => dishesFor(c.id, state.mealType).length > 0)
  const mealName = state.mealType ?? 'meal'

  function selectCuisine(id: string) {
    set({ cuisine: id, selectedDishes: [], isCustomDish: false, customDishName: '', customDishDescription: '' })
  }

  function toggleDish(dish: string) {
    const dishes = state.selectedDishes.includes(dish)
      ? state.selectedDishes.filter((d) => d !== dish)
      : [...state.selectedDishes, dish]
    set({ selectedDishes: dishes, isCustomDish: false })
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">Pick a cuisine & dish</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a cuisine first, then select the dishes you'd like.
        </p>
      </div>

      {/* Cuisine selector — fades out once a cuisine is picked */}
      {!state.cuisine && (
        <div key="cuisines" className="animate-fade-in">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Cuisines for {mealName}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {availableCuisines.map((c) => (
              <button
                key={c.id}
                onClick={() => selectCuisine(c.id)}
                className={cn(TILE_BASE, 'flex flex-col items-center gap-2 p-4 text-center', TILE_OFF)}
              >
                <span className="text-3xl" aria-hidden="true">{c.emoji}</span>
                <span className="text-sm font-semibold text-foreground">{c.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dish selection — fades in for the chosen cuisine */}
      {state.cuisine && (
        <div key="dishes" className="animate-fade-in">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {state.cuisine} · {mealName}
              </p>
              <p className="text-xs text-muted-foreground">Select one or more dishes.</p>
            </div>
            <button
              onClick={() => selectCuisine('')}
              className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Change cuisine
            </button>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {categories.map((cat) => (
              <div key={cat.category} className="rounded-2xl border border-border/70 bg-muted/30 p-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">
                  {cat.category}
                </p>
                <div className="flex flex-wrap gap-2">
                  {cat.items.map((dish) => (
                    <button
                      key={dish}
                      onClick={() => toggleDish(dish)}
                      aria-pressed={state.selectedDishes.includes(dish)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        state.selectedDishes.includes(dish)
                          ? 'border-primary bg-primary text-white shadow-card'
                          : 'border-border bg-card text-foreground hover:border-primary-300 hover:bg-primary-50',
                      )}
                    >
                      {state.selectedDishes.includes(dish) && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      {dish}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            {/* Custom dish */}
            <div className="mt-5 rounded-2xl border-2 border-dashed border-primary-200 bg-primary-50/40 p-4">
              <button
                onClick={() => set({ isCustomDish: !state.isCustomDish, selectedDishes: [] })}
                className="flex w-full items-center gap-2 rounded-lg text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Plus className="h-4 w-4" />
                {state.isCustomDish ? 'Cancel custom dish' : 'Add a custom dish not listed above'}
              </button>
              {state.isCustomDish && (
                <div className="mt-4 flex flex-col gap-3">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Dish Name *
                    </label>
                    <Input
                      className="mt-1"
                      placeholder="e.g. Khichadi, Sabudana Vada, Litti Chokha..."
                      value={state.customDishName}
                      onChange={(e) => set({ customDishName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Describe the dish (optional)
                    </label>
                    <Textarea
                      className="mt-1 resize-none"
                      rows={3}
                      placeholder="Describe what this dish is, how it should taste, any specific regional style..."
                      value={state.customDishDescription}
                      onChange={(e) => set({ customDishDescription: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Selection summary */}
            {(state.selectedDishes.length > 0 || (state.isCustomDish && state.customDishName)) && (
              <div className="mt-4 rounded-2xl border border-primary-200 bg-primary-50 p-4">
                <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Selected</p>
                <div className="flex flex-wrap gap-1">
                  {state.selectedDishes.map((d) => (
                    <span key={d} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {d}
                    </span>
                  ))}
                  {state.isCustomDish && state.customDishName && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {state.customDishName} (custom)
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Chef bring note */}
            <p className="mt-4 text-xs text-muted-foreground flex items-center gap-1">
              <ChefHat className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              The chef can bring up to 3 missing ingredients if needed.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Step 4: Date & Time (auto-advance on time slot selection) ─────────────────

function StepTime({
  state,
  set,
  onAdvance,
}: {
  state: WizardState
  set: (p: Partial<WizardState>) => void
  onAdvance: () => void
}) {
  const today = new Date().toISOString().split('T')[0]

  const filteredSlots = (): string[] => {
    if (!state.mealType) return ['7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM', '10:00 PM']
    const breakfastSlots = ['7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM']
    const lunchSlots = ['12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM']
    const dinnerSlots = ['6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM', '10:00 PM']
    return state.mealType === 'breakfast' ? breakfastSlots
      : state.mealType === 'lunch' ? lunchSlots
      : dinnerSlots
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">When should the chef arrive?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The chef arrives ~30 minutes before the meal time to prep and cook.
        </p>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Select Date *</p>
        <Input
          type="date"
          min={today}
          value={state.date}
          onChange={(e) => set({ date: e.target.value, timeSlot: null })}
          className="max-w-xs"
        />
      </div>

      {state.date && (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Select Arrival Time *
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
            {filteredSlots().map((slot) => (
              <button
                key={slot}
                onClick={() => { set({ timeSlot: slot }); onAdvance() }}
                aria-pressed={state.timeSlot === slot}
                className={cn(
                  'flex items-center justify-center gap-1 rounded-xl border py-3 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  state.timeSlot === slot
                    ? 'border-primary bg-primary text-white shadow-card'
                    : 'border-border bg-card text-foreground hover:border-primary-300 hover:bg-primary-50',
                )}
              >
                <Clock className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                {slot}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Step 5: Review & confirm ──────────────────────────────────────────────────

function StepReview({
  state,
  set,
  onConfirm,
  isLoading,
  hasChef,
}: {
  state: WizardState
  set: (p: Partial<WizardState>) => void
  onConfirm: () => void
  isLoading: boolean
  hasChef: boolean
}) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [priceOpen, setPriceOpen] = useState(false)

  const price = calcPrice(state)
  const dishSummary = state.isCustomDish
    ? state.customDishName || 'Custom dish'
    : state.selectedDishes.join(', ') || '—'

  const peopleLabel = PEOPLE_OPTIONS.find((p) => p.id === state.peopleCount)?.label ?? state.peopleCount ?? '—'
  const mealLabel = state.mealType
    ? state.mealType.charAt(0).toUpperCase() + state.mealType.slice(1)
    : '—'

  // Format date nicely
  const dateLabel = state.date
    ? new Date(state.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
    : '—'

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">Review & Confirm</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {hasChef
            ? 'Confirm to send this booking request to the chef.'
            : 'Confirm to post your request to available chefs.'}
        </p>
      </div>

      {/* Special instructions */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
        <label className="text-sm font-semibold text-foreground">
          Any special instructions?{' '}
          <span className="font-normal text-muted-foreground text-xs">(optional)</span>
        </label>
        <Textarea
          className="mt-2 resize-none"
          rows={2}
          placeholder="e.g. Use less oil"
          value={state.customInstructions}
          onChange={(e) => set({ customInstructions: e.target.value })}
        />
      </div>

      {/* Booking summary — collapsed */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
        {/* Always visible row */}
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="font-medium text-foreground">{dishSummary}</span>
            <span className="text-muted-foreground">{peopleLabel}</span>
            <span className="text-muted-foreground">{dateLabel}{state.timeSlot ? ` · ${state.timeSlot}` : ''}</span>
          </div>
          <button
            onClick={() => setDetailsOpen((o) => !o)}
            className="shrink-0 flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            aria-label={detailsOpen ? 'Hide details' : 'Show details'}
          >
            Details
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', detailsOpen && 'rotate-180')} />
          </button>
        </div>

        {/* Expanded details */}
        {detailsOpen && (
          <div className="border-t border-border px-4 pb-4 pt-3 flex flex-col gap-2">
            {[
              { label: 'Meal', value: mealLabel },
              { label: 'People', value: peopleLabel },
              { label: 'Cuisine', value: state.cuisine ?? '—' },
              { label: 'Dish(es)', value: dishSummary },
              { label: 'Date', value: dateLabel },
              { label: 'Arrival Time', value: state.timeSlot ?? '—' },
              ...(state.customInstructions ? [{ label: 'Instructions', value: state.customInstructions }] : []),
            ].map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-2 text-sm">
                <span className="shrink-0 text-muted-foreground">{row.label}</span>
                <span className="text-right font-medium text-foreground">{row.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pricing — collapsed */}
      <div className="rounded-2xl border border-primary-200 bg-primary-50 overflow-hidden">
        {/* Always visible: total */}
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-1.5">
            <IndianRupee className="h-4 w-4 text-primary" />
            <span className="text-sm font-bold text-foreground">Total</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold text-primary tabular-nums">{fmt(price.total)}</span>
            <button
              onClick={() => setPriceOpen((o) => !o)}
              className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              aria-label={priceOpen ? 'Hide breakdown' : 'Show breakdown'}
            >
              Breakdown
              <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', priceOpen && 'rotate-180')} />
            </button>
          </div>
        </div>

        {/* Expanded price breakdown */}
        {priceOpen && (
          <div className="border-t border-primary-200 px-4 pb-4 pt-3 flex flex-col gap-2">
            {[
              { label: 'Chef service fee', value: fmt(price.chefFee) },
              { label: 'Travel fee', value: fmt(price.travelFee + price.convenienceFee) },
              { label: 'Platform fee (8%)', value: fmt(price.platformFee) },
              { label: 'GST (5%)', value: fmt(price.gst) },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-medium tabular-nums">{row.value}</span>
              </div>
            ))}
            <div className="border-t border-primary-200 pt-2 flex items-center justify-between">
              <span className="font-bold text-foreground text-sm">Total</span>
              <span className="font-bold text-primary tabular-nums">{fmt(price.total)}</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              * Price is fixed by the platform. No negotiation.
            </p>
          </div>
        )}
      </div>

      <Button
        size="lg"
        className="w-full text-base font-bold shadow-glow"
        onClick={onConfirm}
        disabled={isLoading}
      >
        {isLoading ? (
          <><Loader2 className="h-5 w-5 animate-spin mr-2" /> {hasChef ? 'Sending request…' : 'Posting request…'}</>
        ) : (
          <><UtensilsCrossed className="h-5 w-5 mr-2" /> {hasChef ? 'Confirm & Send to Chef' : 'Confirm & Find a Chef'}</>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        {hasChef
          ? 'The chef will accept or decline your request. You are not charged until the session is complete.'
          : 'Your request will be visible to verified chefs in your area. You are not charged until you accept a chef\'s offer.'}
      </p>
    </div>
  )
}

export default function BookChefPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const { toast } = useToast()

  // If chefId is in the URL, the user came from the Browse Chefs page and
  // wants to book that specific chef directly.
  const chefId = searchParams.get('chefId') ?? null

  const [step, setStep] = useState(1)
  const [state, setState] = useState<WizardState>(() => {
    const meal = searchParams.get('meal') as MealType | null
    return { ...INITIAL_STATE, mealType: meal ?? null }
  })
  const [isLoading, setIsLoading] = useState(false)
  const [payFor, setPayFor] = useState<{ id: string; amount: number } | null>(null)

  useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  function set(patch: Partial<WizardState>) {
    setState((prev) => {
      // A different meal means different dishes — start the cuisine/dish pick afresh
      const mealChanged = patch.mealType !== undefined && patch.mealType !== prev.mealType && prev.mealType !== null
      return {
        ...prev,
        ...(mealChanged
          ? { cuisine: null, selectedDishes: [], isCustomDish: false, customDishName: '', customDishDescription: '' }
          : {}),
        ...patch,
      }
    })
  }

  function goBack() {
    // Inside the dish list, "back" returns to the cuisine grid first
    if (step === 3 && state.cuisine) {
      set({ cuisine: null, selectedDishes: [], isCustomDish: false, customDishName: '', customDishDescription: '' })
      return
    }
    setStep((s) => Math.max(1, s - 1))
  }

  function advance() {
    setStep((s) => Math.min(STEPS.length, s + 1))
  }

  function canAdvance(): boolean {
    switch (step) {
      case 1: return !!state.mealType
      case 2: return !!state.peopleCount
      case 3:
        if (!state.cuisine) return false
        if (state.isCustomDish) return !!state.customDishName.trim()
        return state.selectedDishes.length > 0
      case 4: return !!state.date && !!state.timeSlot
      default: return true
    }
  }

  async function handleConfirm() {
    setIsLoading(true)
    try {
      const dishName = state.isCustomDish
        ? state.customDishName
        : state.selectedDishes.join(', ')

      const notes = state.customInstructions.trim()

      const timeMap: Record<string, string> = {
        '7:00 AM': '07:00', '8:00 AM': '08:00', '9:00 AM': '09:00',
        '10:00 AM': '10:00', '11:00 AM': '11:00', '12:00 PM': '12:00',
        '1:00 PM': '13:00', '2:00 PM': '14:00', '3:00 PM': '15:00',
        '6:00 PM': '18:00', '7:00 PM': '19:00', '8:00 PM': '20:00',
        '9:00 PM': '21:00', '10:00 PM': '22:00',
      }

      const fixedBudget = calcPrice(state).total
      const fullDishName = notes ? `${dishName} (${state.mealType}) — ${notes}` : `${dishName} (${state.mealType})`
      const isoDate = new Date(`${state.date}T${timeMap[state.timeSlot!] ?? '19:00'}:00`).toISOString()
      const time = timeMap[state.timeSlot!] ?? '19:00'

      if (chefId) {
        // Direct booking — user picked a specific chef; platform price is fixed
        const created = await createDirectBooking({
          chefId,
          dishName: fullDishName,
          cuisine: state.cuisine!,
          peopleCount: PEOPLE_NUM[state.peopleCount!],
          date: isoDate,
          time,
          budget: fixedBudget,
          ingredientsList: [],
        })
        toast({
          title: 'Booking request sent!',
          description: 'Choose how you would like to pay.',
        })
        // Final step: payment method
        setPayFor({ id: created.data.id, amount: created.data.agreedPrice ?? fixedBudget })
      } else {
        // Open request — visible to all chefs in the area
        await createRequest({
          dishName: fullDishName,
          cuisine: state.cuisine!,
          peopleCount: PEOPLE_NUM[state.peopleCount!],
          date: isoDate,
          time,
          budget: fixedBudget,
          ingredientsList: [],
        })
        toast({
          title: 'Request posted!',
          description: 'Chefs in your area will see your request and send offers.',
        })
        router.push('/requests')
      }
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Something went wrong',
        description: getErrorMessage(err, 'Please try again.'),
      })
    } finally {
      setIsLoading(false)
    }
  }

  if (!isHydrated || !user) return null

  return (
    <DashboardLayout>
      <div className="w-full">
        {/* Header */}
        <div className="mb-6">
          <p className="eyebrow">Step {step} of {STEPS.length}</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Book a <span className="gradient-text">Chef</span>
          </h1>
        </div>

        {/* Progress */}
        <div className="mb-8 rounded-2xl border border-border bg-muted p-4 sm:px-8 sm:py-5">
          <StepProgress current={step} />
        </div>

        <div>
        <div>
        {/* Step content */}
        <Card className="rounded-2xl shadow-card-md">
          <CardContent className="p-4 sm:p-6">
            {step === 1 && <StepMeal state={state} set={set} onAdvance={advance} />}
            {step === 2 && <StepPeople state={state} set={set} onAdvance={advance} />}
            {step === 3 && <StepCuisineAndDish state={state} set={set} />}
            {step === 4 && <StepTime state={state} set={set} onAdvance={advance} />}
            {step === 5 && (
              <StepReview state={state} set={set} onConfirm={handleConfirm} isLoading={isLoading} hasChef={!!chefId} />
            )}
          </CardContent>
        </Card>

        {/* Navigation — only show Back + Next for steps that need it */}
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {step > 1 ? (
            <Button variant="outline" onClick={goBack} className="w-full sm:w-auto">
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
          ) : (
            <span />
          )}

          {/* Show Next only on step 3 (dish selection needs explicit confirm) */}
          {step === 3 && state.cuisine && (
            <Button
              onClick={advance}
              disabled={!canAdvance()}
              className="w-full sm:w-auto"
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>
        </div>
        </div>
      </div>
      <PaymentMethodPicker
        bookingId={payFor?.id ?? null}
        amount={payFor?.amount ?? 0}
        open={payFor !== null}
        onOpenChange={(o) => { if (!o) { setPayFor(null); router.push('/bookings') } }}
        onDone={() => router.push('/bookings')}
      />
    </DashboardLayout>
  )
}
