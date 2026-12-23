'use client'

import { useState, useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { useAuth } from '@/providers/auth-provider'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2, Camera, Save, Trash2, Globe } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/lib/api/client'
import { useAvatarUpload } from '@/hooks/use-avatar-upload'
import { useLocale } from '@/hooks/use-locale'
import type { Profile, UpdateProfileDto } from '@/types/profile'
import type { Locale } from '@/i18n/config'

export default function SettingsPage() {
  const t = useTranslations('settings')
  const { user } = useAuth()
  const { locale, locales, setLocale } = useLocale()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Avatar upload hook
  const { uploading, progress, uploadAvatar, deleteAvatar } = useAvatarUpload(
    user?.id || '',
    {
      onSuccess: (url) => {
        setAvatarUrl(url)
        toast.success(t('avatar.updated'))
      },
      onError: (error) => {
        toast.error(error.message)
      },
    }
  )

  // Form state
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [website, setWebsite] = useState('')

  // Load profile on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await api.get<Profile>('/auth/me')
        setProfile(response.data)
        setFullName(response.data.fullName || '')
        setBio(response.data.bio || '')
        setWebsite(response.data.website || '')
        setAvatarUrl(response.data.avatarUrl || null)
      } catch (error) {
        console.error('Error loading profile:', error)
        toast.error(t('errors.loadingProfile'))
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      loadProfile()
    }
  }, [user, t])

  // Handle file selection
  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      await uploadAvatar(file)
    } catch {
      // Error already handled by hook
    }

    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Handle avatar removal
  const handleRemoveAvatar = async () => {
    if (!confirm(t('avatar.confirmRemove'))) return

    try {
      await deleteAvatar()
      setAvatarUrl(null)
      toast.success(t('avatar.removed'))
    } catch {
      // Error already handled by hook
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)

      const updateData: UpdateProfileDto = {
        fullName: fullName || undefined,
        bio: bio || undefined,
        website: website || undefined,
      }

      const response = await api.patch<Profile>('/auth/me', updateData)
      setProfile(response.data)
      toast.success(t('save.success'))
    } catch (error) {
      console.error('Error updating profile:', error)
      toast.error(t('save.error'))
    } finally {
      setSaving(false)
    }
  }

  const createdAt = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : null

  const userInitials = (fullName || user?.email || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{t('title')}</h2>
        <p className="text-muted-foreground">{t('description')}</p>
      </div>

      {/* Profile Card */}
      <Card>
        <CardHeader>
          <CardTitle>{t('profile.title')}</CardTitle>
          <CardDescription>{t('profile.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar Section */}
          <div className="flex items-center gap-6">
            <div className="relative">
              <Avatar className="h-20 w-20">
                <AvatarImage src={avatarUrl || undefined} />
                <AvatarFallback className="text-lg">{userInitials}</AvatarFallback>
              </Avatar>
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                  <Loader2 className="h-6 w-6 animate-spin text-white" />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="mr-2 h-4 w-4" />
                  {avatarUrl ? t('avatar.change') : t('avatar.add')}
                </Button>
                {avatarUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={uploading}
                    onClick={handleRemoveAvatar}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
              {uploading && (
                <div className="w-40">
                  <Progress value={progress} className="h-1" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('avatar.uploading', { progress })}
                  </p>
                </div>
              )}
              {!uploading && (
                <p className="text-xs text-muted-foreground">
                  {t('avatar.formats')}
                </p>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fullName">{t('profile.fullName')}</Label>
              <Input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('profile.fullNamePlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t('profile.email')}</Label>
              <Input
                id="email"
                type="email"
                value={user?.email || ''}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground">
                {t('profile.emailCannotChange')}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">{t('profile.bio')}</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t('profile.bioPlaceholder')}
              rows={3}
              maxLength={280}
            />
            <p className="text-xs text-muted-foreground text-right">
              {t('profile.bioCount', { count: bio.length })}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="website">{t('profile.website')}</Label>
            <Input
              id="website"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder={t('profile.websitePlaceholder')}
            />
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('save.saving')}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {t('save.button')}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Account Info Card */}
      <Card>
        <CardHeader>
          <CardTitle>{t('account.title')}</CardTitle>
          <CardDescription>{t('account.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {t('account.createdAt')}{' '}
            <span className="font-medium text-foreground">{createdAt || 'N/A'}</span>
          </p>
        </CardContent>
      </Card>

      {/* Language Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            {t('language.title')}
          </CardTitle>
          <CardDescription>{t('language.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="language">{t('language.current')}</Label>
            <Select
              value={locale}
              onValueChange={(value) => setLocale(value as Locale)}
            >
              <SelectTrigger id="language" className="w-full md:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {locales.map((loc) => (
                  <SelectItem key={loc} value={loc}>
                    {t(`language.${loc}` as 'language.en' | 'language.pt-BR')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
