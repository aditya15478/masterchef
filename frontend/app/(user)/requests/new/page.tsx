'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useForm, type SubmitHandler, Controller } from 'react-hook-form'
import { ArrowLeft, Plus, X, Loader2, ChefHat } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import type { UserAddress, BookingRequest } from '@/types'

// ── Constants ─────────────────────────────────────────────────

const CUISINES = [
  'North Indian', 'South Indian', 'Mughlai', 'Bengali',
  'Italian', 'Continental', 'Chinese', 'Thai',
  'Mediterranean', 'Mexican', 'Japanese', 'Other',
]

// ── Form type ─────────────────────────────────────────────────

interface RequestForm {
  dishName: string
  cuisine: string
  peopleCount: number
  date: string
  time: string
  budget: number
  addressId: string
}

// ── NewRequestPage ────────────────────────────────────────────

export default function NewRequestPage() {
  const router   = useRouter()
  const { toast }= useToast()

  const [addresses, setAddresses]           = React.useState<UserAddress[]>([])
  const [ingredients, setIngredients]       = React.useState<string[]>([])
  const [ingredientInput, setIngredientInput] = React.useState('')

  const {
    register,
    handleSubmit,
    control,
    formState: { isSubmitting, errors },
  } = useForm<RequestForm>({
    defaultValues: {
      peopleCount: 2,
      budget: 1500,
    },
  })

  // Load saved addresses
  React.useEffect(() => {
    apiClient
      .get<{ data: UserAddress[] }>('/api/v1/users/addresses')
      .then(({ data }) => setAddresses(data.data))
      .catch(() => toast({ title: 'Could not load your saved addresses', variant: 'destructive' }))
  }, [toast])

  // ── Ingredient tag input ──────────────────────────────────────

  const addIngredient = () => {
    const val = ingredientInput.trim()
    if (val && !ingredients.includes(val)) {
      setIngredients((prev) => [...prev, val])
      setIngredientInput('')
    }
  }

  const removeIngredient = (item: string) => {
    setIngredients((prev) => prev.filter((i) => i !== item))
  }

  const handleIngredientKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addIngredient()
    }
  }

  // ── Submit ────────────────────────────────────────────────────

  const onSubmit: SubmitHandler<RequestForm> = async (values) => {
    try {
      const { data } = await apiClient.post<{ data: BookingRequest }>('/api/v1/requests', {
        ...values,
        peopleCount: Number(values.peopleCount),
        budget: Number(values.budget),
        ingredientsList: ingredients,
      })
      toast({ title: 'Request submitted!', description: 'Chefs will see your request shortly.' })
      router.push(`/requests/${data.data.id}`)
    } catch {
      toast({ title: 'Failed to submit request', variant: 'destructive' })
    }
  }

  // Today's date as min date
  const today = new Date().toISOString().split('T')[0]

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Back */}
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {/* Header */}
        <div className="flex items-center gap-4 rounded-3xl border border-border bg-muted p-5 sm:p-6">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-glow">
            <ChefHat className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="eyebrow">New request</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Request a Chef
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Fill in the details and chefs will send you their offers.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Card className="rounded-2xl shadow-card">
            <CardHeader>
              <CardTitle>Dish & Cuisine</CardTitle>
              <CardDescription>What do you want prepared?</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="dishName">Dish name</Label>
                <Input
                  id="dishName"
                  placeholder="e.g. Butter Chicken, Biryani"
                  {...register('dishName', { required: 'Dish name is required' })}
                  aria-invalid={!!errors.dishName}
                />
                {errors.dishName && (
                  <p className="text-xs text-destructive">{errors.dishName.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cuisine">Cuisine type</Label>
                <Controller
                  control={control}
                  name="cuisine"
                  rules={{ required: 'Cuisine is required' }}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="cuisine" aria-invalid={!!errors.cuisine}>
                        <SelectValue placeholder="Select cuisine" />
                      </SelectTrigger>
                      <SelectContent>
                        {CUISINES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.cuisine && (
                  <p className="text-xs text-destructive">{errors.cuisine.message}</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="mt-5 rounded-2xl shadow-card">
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    min={today}
                    {...register('date', { required: 'Date is required' })}
                    aria-invalid={!!errors.date}
                  />
                  {errors.date && (
                    <p className="text-xs text-destructive">{errors.date.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="time">Time</Label>
                  <Input
                    id="time"
                    type="time"
                    {...register('time', { required: 'Time is required' })}
                    aria-invalid={!!errors.time}
                  />
                  {errors.time && (
                    <p className="text-xs text-destructive">{errors.time.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="peopleCount">Number of guests</Label>
                  <Input
                    id="peopleCount"
                    type="number"
                    min={1}
                    max={100}
                    {...register('peopleCount', {
                      required: 'Required',
                      min: { value: 1, message: 'Minimum 1' },
                    })}
                    aria-invalid={!!errors.peopleCount}
                  />
                  {errors.peopleCount && (
                    <p className="text-xs text-destructive">{errors.peopleCount.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="budget">Budget (₹)</Label>
                  <Input
                    id="budget"
                    type="number"
                    min={100}
                    step={100}
                    {...register('budget', {
                      required: 'Budget is required',
                      min: { value: 100, message: 'Minimum ₹100' },
                    })}
                    aria-invalid={!!errors.budget}
                  />
                  {errors.budget && (
                    <p className="text-xs text-destructive">{errors.budget.message}</p>
                  )}
                </div>
              </div>

              {/* Address selector */}
              {addresses.length > 0 && (
                <div className="space-y-1.5">
                  <Label htmlFor="addressId">Delivery address</Label>
                  <Controller
                    control={control}
                    name="addressId"
                    rules={{ required: 'Please select an address' }}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="addressId" aria-invalid={!!errors.addressId}>
                          <SelectValue placeholder="Select address" />
                        </SelectTrigger>
                        <SelectContent>
                          {addresses.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.address}, {a.city}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.addressId && (
                    <p className="text-xs text-destructive">{errors.addressId.message}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="mt-5 rounded-2xl shadow-card">
            <CardHeader>
              <CardTitle>Ingredients</CardTitle>
              <CardDescription>
                List any specific ingredients you have or prefer. Press Enter to add.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Tag display */}
              {ingredients.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {ingredients.map((ing) => (
                    <span
                      key={ing}
                      className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 ring-1 ring-primary-200"
                    >
                      {ing}
                      <button
                        type="button"
                        onClick={() => removeIngredient(ing)}
                        aria-label={`Remove ${ing}`}
                        className="rounded-full hover:bg-primary-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="flex gap-2">
                <Input
                  value={ingredientInput}
                  onChange={(e) => setIngredientInput(e.target.value)}
                  onKeyDown={handleIngredientKeyDown}
                  placeholder="Type an ingredient and press Enter"
                  aria-label="Add ingredient"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={addIngredient}
                  aria-label="Add ingredient"
                  className="shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Separator className="my-6" />

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={isSubmitting} className="gap-2 shadow-glow">
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Submit Request
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  )
}
