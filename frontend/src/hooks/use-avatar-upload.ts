import { useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import api from '@/lib/api/client'
import type { Profile } from '@/types/profile'

interface UseAvatarUploadOptions {
  onSuccess?: (avatarUrl: string) => void
  onError?: (error: Error) => void
}

interface UseAvatarUploadReturn {
  uploading: boolean
  progress: number
  uploadAvatar: (file: File) => Promise<string | null>
  deleteAvatar: () => Promise<boolean>
}

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

export function useAvatarUpload(
  userId: string,
  options: UseAvatarUploadOptions = {}
): UseAvatarUploadReturn {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const uploadAvatar = useCallback(
    async (file: File): Promise<string | null> => {
      // Validate file
      if (!ALLOWED_TYPES.includes(file.type)) {
        const error = new Error(
          'Unsupported file type. Use JPG, PNG, GIF or WebP.'
        )
        options.onError?.(error)
        throw error
      }

      if (file.size > MAX_FILE_SIZE) {
        const error = new Error('File is too large. Maximum size is 5MB.')
        options.onError?.(error)
        throw error
      }

      try {
        setUploading(true)
        setProgress(10)

        const supabase = createClient()

        // Generate unique filename with timestamp
        const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg'
        const fileName = `${userId}/avatar-${Date.now()}.${fileExt}`

        setProgress(30)

        // Delete existing avatar first (if any)
        const { data: existingFiles } = await supabase.storage
          .from('avatars')
          .list(userId)

        if (existingFiles && existingFiles.length > 0) {
          const filesToDelete = existingFiles.map((f) => `${userId}/${f.name}`)
          await supabase.storage.from('avatars').remove(filesToDelete)
        }

        setProgress(50)

        // Upload new avatar
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: true,
          })

        if (uploadError) {
          throw new Error(uploadError.message)
        }

        setProgress(70)

        // Get public URL
        const {
          data: { publicUrl },
        } = supabase.storage.from('avatars').getPublicUrl(fileName)

        // Add cache buster to force refresh
        const avatarUrl = `${publicUrl}?t=${Date.now()}`

        setProgress(85)

        // Update profile with new avatar URL
        await api.patch<Profile>('/auth/me', { avatarUrl })

        setProgress(100)

        options.onSuccess?.(avatarUrl)
        return avatarUrl
      } catch (error) {
        const err =
          error instanceof Error ? error : new Error('Avatar upload failed')
        options.onError?.(err)
        throw err
      } finally {
        setUploading(false)
        setProgress(0)
      }
    },
    [userId, options]
  )

  const deleteAvatar = useCallback(async (): Promise<boolean> => {
    try {
      setUploading(true)

      const supabase = createClient()

      // List and delete all files in user's folder
      const { data: files } = await supabase.storage
        .from('avatars')
        .list(userId)

      if (files && files.length > 0) {
        const filesToDelete = files.map((f) => `${userId}/${f.name}`)
        await supabase.storage.from('avatars').remove(filesToDelete)
      }

      // Update profile to remove avatar URL
      await api.patch<Profile>('/auth/me', { avatarUrl: '' })

      return true
    } catch (error) {
      const err =
        error instanceof Error ? error : new Error('Could not remove avatar')
      options.onError?.(err)
      throw err
    } finally {
      setUploading(false)
    }
  }, [userId, options])

  return {
    uploading,
    progress,
    uploadAvatar,
    deleteAvatar,
  }
}
