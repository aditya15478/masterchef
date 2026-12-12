'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { Camera, Save, Loader2, MapPin, Plus, Trash2, ImagePlus, X as XIcon } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useAuthStore, type AuthUser } from '@/store/auth.store'
import { useToast } from '@/hooks/useToast'
import { apiClient } from '@/lib/axios'
import { Role } from '@/types'
import type { UserAddress, ChefProfile } from '@/types'

// ── Tab IDs ───────────────────────────────────────────────────

type Tab = 'profile' | 'chef' | 'addresses'

// ── Form types ────────────────────────────────────────────────

interface ProfileForm {
  name: string
  email: string
  phone: string
}

interface ChefProfileForm {
  experienceYears: number
  specialties: string
  healthCertificate: string
}

interface AddressForm {
  address: string
  city: string
  state: string
  country: string
  latitude: string
  longitude: string
}

// ── Helpers ───────────────────────────────────────────────────

function initials(name: string): string {
  return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

// ── Profile Page ──────────────────────────────────────────────

export default function ProfilePage() {
  const router = useRouter()
  const { user, updateUser, isAuthenticated, isHydrated, hydrateFromStorage } = useAuthStore()
  const { toast } = useToast()

  React.useEffect(() => { hydrateFromStorage() }, [hydrateFromStorage])

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated) router.replace('/login')
  }, [isHydrated, isAuthenticated, router])

  const [activeTab, setActiveTab] = React.useState<Tab>('profile')
  const [uploading, setUploading] = React.useState(false)
  const [chefProfile, setChefProfile] = React.useState<ChefProfile | null>(null)
  const [addresses, setAddresses] = React.useState<UserAddress[]>([])
  const [showAddressForm, setShowAddressForm] = React.useState(false)
  const [deletingAddressId, setDeletingAddressId] = React.useState<string | null>(null)

  // Dish photos state
  const [dishPhotos, setDishPhotos] = React.useState<string[]>([])
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false)
  const [deletingPhotoUrl, setDeletingPhotoUrl] = React.useState<string | null>(null)
  const dishPhotoInputRef = React.useRef<HTMLInputElement>(null)

  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // ── Profile form ─────────────────────────────────────────────
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { isSubmitting: isProfileSaving, errors: profileErrors },
    reset: resetProfile,
  } = useForm<ProfileForm>({
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
    },
  })

  // ── Chef profile form ─────────────────────────────────────────
  const {
    register: registerChef,
    handleSubmit: handleChefSubmit,
    formState: { isSubmitting: isChefSaving, errors: chefErrors },
    reset: resetChef,
  } = useForm<ChefProfileForm>()

  // ── Address form ──────────────────────────────────────────────
  const {
    register: registerAddress,
    handleSubmit: handleAddressSubmit,
    formState: { isSubmitting: isAddressSaving, errors: addressErrors },
    reset: resetAddress,
  } = useForm<AddressForm>()

  // ── Load chef profile + addresses ────────────────────────────
  React.useEffect(() => {
    if (!user) return
    resetProfile({ name: user.name, email: user.email, phone: user.phone ?? '' })

    if (user.role === Role.CHEF || user.role === Role.ADMIN) {
      apiClient
        .get<{ data: ChefProfile }>('/api/v1/chefs/me')
        .then(({ data }) => {
          setChefProfile(data.data)
          resetChef({
            experienceYears: data.data.experienceYears,
            specialties: data.data.specialties.join(', '),
            healthCertificate: data.data.healthCertificate ?? '',
          })
        })
        .catch(() => null)
    }

    apiClient
      .get<{ data: UserAddress[] }>('/api/v1/users/addresses')
      .then(({ data }) => setAddresses(data.data))
      .catch(() => toast({ title: 'Could not load your saved addresses', variant: 'destructive' }))

    if (user.role === Role.CHEF || user.role === Role.ADMIN) {
      apiClient
        .get<{ data: { photos: string[] } }>('/api/v1/chefs/photos')
        .then(({ data }) => setDishPhotos(data.data?.photos ?? []))
        .catch(() => toast({ title: 'Could not load your dish photos', variant: 'destructive' }))
    }
  }, [user, resetProfile, resetChef, toast])

  // ── Handlers ──────────────────────────────────────────────────

  const onProfileSave: SubmitHandler<ProfileForm> = async (values) => {
    try {
      const { data } = await apiClient.patch<{ data: AuthUser }>('/api/v1/users/profile', values)
      updateUser(data.data)
      toast({ title: 'Profile updated', description: 'Your changes have been saved.' })
    } catch {
      toast({ title: 'Save failed', description: 'Please try again.', variant: 'destructive' })
    }
  }

  const onChefSave: SubmitHandler<ChefProfileForm> = async (values) => {
    try {
      const payload = {
        experienceYears: Number(values.experienceYears),
        specialties: values.specialties.split(',').map((s) => s.trim()).filter(Boolean),
        healthCertificate: values.healthCertificate || undefined,
      }
      const { data } = await apiClient.patch<{ data: ChefProfile }>('/api/v1/chefs/profile', payload)
      setChefProfile(data.data)
      toast({ title: 'Chef profile updated' })
    } catch {
      toast({ title: 'Save failed', description: 'Please try again.', variant: 'destructive' })
    }
  }

  const onAddressSave: SubmitHandler<AddressForm> = async (values) => {
    try {
      const { data } = await apiClient.post<{ data: UserAddress }>('/api/v1/users/addresses', {
        ...values,
        latitude: parseFloat(values.latitude),
        longitude: parseFloat(values.longitude),
      })
      setAddresses((prev) => [...prev, data.data])
      resetAddress()
      setShowAddressForm(false)
      toast({ title: 'Address added' })
    } catch {
      toast({ title: 'Failed to add address', variant: 'destructive' })
    }
  }

  const handleDeleteAddress = async (id: string) => {
    setDeletingAddressId(id)
    try {
      await apiClient.delete(`/api/v1/users/addresses/${id}`)
      setAddresses((prev) => prev.filter((a) => a.id !== id))
      toast({ title: 'Address removed' })
    } catch {
      toast({ title: 'Failed to remove address', variant: 'destructive' })
    } finally {
      setDeletingAddressId(null)
    }
  }

  const handleDishPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingPhoto(true)
    try {
      const form = new FormData()
      form.append('photo', file)
      const { data } = await apiClient.post<{ data: { url: string; photos: string[] } }>(
        '/api/v1/chefs/photos',
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      setDishPhotos(data.data?.photos ?? (data.data?.url ? [...dishPhotos, data.data.url] : dishPhotos))
      toast({ title: 'Photo uploaded' })
    } catch {
      toast({ title: 'Upload failed', variant: 'destructive' })
    } finally {
      setUploadingPhoto(false)
      if (dishPhotoInputRef.current) dishPhotoInputRef.current.value = ''
    }
  }

  const handleDeleteDishPhoto = async (url: string) => {
    setDeletingPhotoUrl(url)
    try {
      await apiClient.delete('/api/v1/chefs/photos', { data: { url } })
      setDishPhotos((prev) => prev.filter((p) => p !== url))
      toast({ title: 'Photo removed' })
    } catch {
      toast({ title: 'Failed to remove photo', variant: 'destructive' })
    } finally {
      setDeletingPhotoUrl(null)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const form = new FormData()
      form.append('image', file)
      const { data } = await apiClient.post<{ data: { url: string } }>(
        '/api/v1/users/profile/image',
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      updateUser({ profileImage: data.data.url })
      toast({ title: 'Profile photo updated' })
    } catch {
      toast({ title: 'Upload failed', variant: 'destructive' })
    } finally {
      setUploading(false)
    }
  }

  // ── Tab definitions ───────────────────────────────────────────

  const TABS: { id: Tab; label: string }[] = [
    { id: 'profile', label: 'Profile Info' },
    ...((user?.role === Role.CHEF || user?.role === Role.ADMIN)
      ? [{ id: 'chef' as Tab, label: 'Chef Profile' }]
      : []),
    { id: 'addresses', label: 'Addresses' },
  ]

  if (!isHydrated || !user) return null

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header */}
        <div>
          <p className="eyebrow">Account</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">My Profile</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Manage your personal information and settings.
          </p>
        </div>

        {/* Avatar card */}
        <Card className="overflow-hidden rounded-3xl border-border bg-white shadow-card-md">
          <div className="surface-hero bg-dots h-28 sm:h-36" aria-hidden="true" />
          <CardContent className="flex flex-col gap-4 px-6 pb-6 pt-0 sm:flex-row sm:items-end sm:gap-5">
            <div className="relative -mt-12 w-fit sm:-mt-14">
              <Avatar className="h-24 w-24 border-4 border-white shadow-card-md sm:h-28 sm:w-28">
                <AvatarImage src={user.profileImage ?? undefined} alt={user.name} />
                <AvatarFallback className="bg-primary-50 text-2xl font-semibold text-primary">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-primary text-white shadow-card hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleImageUpload}
                aria-label="Upload profile photo"
              />
            </div>
            <div className="sm:pb-1">
              <p className="font-display text-xl font-bold text-foreground">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <Badge
                variant={user.role === Role.ADMIN ? 'default' : 'outline'}
                className="mt-2 text-xs"
              >
                {user.role}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <div role="tablist" aria-label="Profile sections" className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeTab === tab.id
                  ? 'border-primary bg-primary text-white shadow-card'
                  : 'border-border bg-white text-muted-foreground hover:border-primary/40 hover:bg-primary-50 hover:text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Profile Info tab */}
        {activeTab === 'profile' && (
          <Card className="rounded-2xl border-border bg-white shadow-card" role="tabpanel">
            <CardHeader>
              <CardTitle className="font-display">Personal Information</CardTitle>
              <CardDescription>Update your name, email and phone number.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit(onProfileSave)} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Full name</Label>
                    <Input
                      id="name"
                      {...registerProfile('name', { required: 'Name is required' })}
                      aria-invalid={!!profileErrors.name}
                    />
                    {profileErrors.name && (
                      <p className="text-xs text-destructive">{profileErrors.name.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email address</Label>
                    <Input
                      id="email"
                      type="email"
                      {...registerProfile('email', {
                        required: 'Email is required',
                        pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' },
                      })}
                      aria-invalid={!!profileErrors.email}
                    />
                    {profileErrors.email && (
                      <p className="text-xs text-destructive">{profileErrors.email.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Phone number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+91 98765 43210"
                      {...registerProfile('phone')}
                    />
                  </div>
                </div>

                <Separator />

                <div className="flex justify-end">
                  <Button type="submit" disabled={isProfileSaving} className="gap-2">
                    {isProfileSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="h-4 w-4" aria-hidden="true" />
                    )}
                    Save changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Chef Profile tab */}
        {activeTab === 'chef' && user.role === Role.CHEF && (
          <Card className="rounded-2xl border-border bg-white shadow-card" role="tabpanel">
            <CardHeader>
              <CardTitle className="font-display">Chef Profile</CardTitle>
              <CardDescription>
                Keep your professional details up to date to attract more bookings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChefSubmit(onChefSave)} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="experienceYears">Years of experience</Label>
                    <Input
                      id="experienceYears"
                      type="number"
                      min={0}
                      max={60}
                      {...registerChef('experienceYears', {
                        required: 'Experience is required',
                        min: { value: 0, message: 'Minimum 0' },
                      })}
                      aria-invalid={!!chefErrors.experienceYears}
                    />
                    {chefErrors.experienceYears && (
                      <p className="text-xs text-destructive">{chefErrors.experienceYears.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="specialties">
                      Specialties
                      <span className="ml-1 text-xs text-muted-foreground">(comma-separated)</span>
                    </Label>
                    <Input
                      id="specialties"
                      placeholder="Italian, BBQ, Pastry"
                      {...registerChef('specialties', { required: 'At least one specialty required' })}
                      aria-invalid={!!chefErrors.specialties}
                    />
                    {chefErrors.specialties && (
                      <p className="text-xs text-destructive">{chefErrors.specialties.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="healthCertificate">Health certificate URL</Label>
                    <Input
                      id="healthCertificate"
                      type="url"
                      placeholder="https://..."
                      {...registerChef('healthCertificate')}
                    />
                  </div>
                </div>

                {chefProfile && (
                  <div className="rounded-xl bg-primary-50 p-4 text-sm ring-1 ring-primary-100">
                    <p className="font-medium text-foreground">
                      Rating:{' '}
                      <span className="text-primary font-bold">
                        {chefProfile.rating.toFixed(1)}/5
                      </span>{' '}
                      &middot; {chefProfile.reviewsCount} reviews
                    </p>
                  </div>
                )}

                <Separator />
                <div className="flex justify-end">
                  <Button type="submit" disabled={isChefSaving} className="gap-2">
                    {isChefSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="h-4 w-4" aria-hidden="true" />
                    )}
                    Save profile
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Dish Photos section — for chefs and super admin in chef tab */}
        {activeTab === 'chef' && (user.role === Role.CHEF || user.role === Role.ADMIN) && (
          <Card className="rounded-2xl border-border bg-white shadow-card" role="region" aria-label="Dish photos">
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="font-display">Dish Photos</CardTitle>
                <CardDescription>
                  Upload photos of your cooking — they appear on your public chef profile.
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={uploadingPhoto}
                onClick={() => dishPhotoInputRef.current?.click()}
                className="gap-2 shrink-0"
              >
                {uploadingPhoto ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                )}
                Upload Photo
              </Button>
              <input
                ref={dishPhotoInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleDishPhotoUpload}
                aria-label="Upload dish photo"
              />
            </CardHeader>
            <CardContent>
              {dishPhotos.length === 0 ? (
                <button
                  type="button"
                  onClick={() => dishPhotoInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-primary-200 bg-primary-50/40 py-10 text-center hover:border-primary hover:bg-primary-50 transition-colors disabled:opacity-50"
                >
                  <ImagePlus className="h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-foreground">No photos yet</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Click to upload your first dish photo</p>
                  </div>
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {dishPhotos.map((url) => (
                    <div key={url} className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted">
                      <img
                        src={url}
                        alt="Dish photo"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <button
                        type="button"
                        disabled={deletingPhotoUrl === url}
                        onClick={() => handleDeleteDishPhoto(url)}
                        aria-label="Remove photo"
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 hover:bg-destructive transition-all"
                      >
                        {deletingPhotoUrl === url ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <XIcon className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                  {/* Upload more tile */}
                  <button
                    type="button"
                    onClick={() => dishPhotoInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-primary-200 bg-primary-50/40 hover:border-primary hover:bg-primary-50 transition-colors disabled:opacity-50"
                  >
                    {uploadingPhoto ? (
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    ) : (
                      <>
                        <Plus className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                        <span className="text-xs text-muted-foreground">Add more</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Addresses tab */}
        {activeTab === 'addresses' && (
          <div className="space-y-4" role="tabpanel">
            {/* Saved addresses */}
            {addresses.map((addr) => (
              <Card key={addr.id} className="shadow-card">
                <CardContent className="flex items-start justify-between gap-4 p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary"><MapPin className="h-4 w-4" aria-hidden="true" /></span>
                    <div className="text-sm">
                      <p className="font-medium text-foreground">{addr.address}</p>
                      <p className="text-muted-foreground">
                        {addr.city}, {addr.state}, {addr.country}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={deletingAddressId === addr.id}
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="Remove address"
                    className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                  >
                    {deletingAddressId === addr.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}

            {/* Add address */}
            {!showAddressForm ? (
              <Button
                variant="outline"
                onClick={() => setShowAddressForm(true)}
                className="w-full gap-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add new address
              </Button>
            ) : (
              <Card className="rounded-2xl border-border bg-white shadow-card">
                <CardHeader>
                  <CardTitle className="text-base">New address</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddressSubmit(onAddressSave)} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="address">Street address</Label>
                      <Textarea
                        id="address"
                        rows={2}
                        {...registerAddress('address', { required: 'Address is required' })}
                        aria-invalid={!!addressErrors.address}
                      />
                      {addressErrors.address && (
                        <p className="text-xs text-destructive">{addressErrors.address.message}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {(['city', 'state', 'country'] as const).map((field) => (
                        <div key={field} className="space-y-1.5">
                          <Label htmlFor={field} className="capitalize">{field}</Label>
                          <Input
                            id={field}
                            {...registerAddress(field, { required: `${field} is required` })}
                            aria-invalid={!!addressErrors[field]}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="latitude">Latitude</Label>
                        <Input
                          id="latitude"
                          type="number"
                          step="any"
                          {...registerAddress('latitude', { required: 'Required' })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="longitude">Longitude</Label>
                        <Input
                          id="longitude"
                          type="number"
                          step="any"
                          {...registerAddress('longitude', { required: 'Required' })}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => { setShowAddressForm(false); resetAddress() }}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={isAddressSaving} className="gap-2">
                        {isAddressSaving && (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        )}
                        Save address
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
