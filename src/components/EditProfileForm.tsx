'use client'

import {
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowUpTrayIcon,
  CameraIcon,
  CheckCircleIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { UserIcon } from '@heroicons/react/24/solid'
import { updateProfile } from '@/app/actions/profile'

export interface EditProfileFormProps {
  initialUsername: string
  initialAvatarUrl: string | null
  email: string | null
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
])
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const AVATAR_OUTPUT_SIZE = 256
const AVATAR_QUALITY = 0.82

async function resizeAvatarToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Could not read the selected image.'))
      img.src = objectUrl
    })

    const canvas = document.createElement('canvas')
    canvas.width = AVATAR_OUTPUT_SIZE
    canvas.height = AVATAR_OUTPUT_SIZE
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Image processing is not supported in this browser.')
    }

    const side = Math.min(image.naturalWidth, image.naturalHeight)
    const sx = (image.naturalWidth - side) / 2
    const sy = (image.naturalHeight - side) / 2

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(
      image,
      sx,
      sy,
      side,
      side,
      0,
      0,
      AVATAR_OUTPUT_SIZE,
      AVATAR_OUTPUT_SIZE
    )

    const webp = canvas.toDataURL('image/webp', AVATAR_QUALITY)
    if (webp.startsWith('data:image/webp;base64,')) {
      return webp
    }
    return canvas.toDataURL('image/jpeg', AVATAR_QUALITY)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function EditProfileForm({
  initialUsername,
  initialAvatarUrl,
  email,
}: EditProfileFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [isPending, startTransition] = useTransition()
  const [isProcessingImage, setIsProcessingImage] = useState(false)

  const [savedUsername, setSavedUsername] = useState(initialUsername)
  const [savedAvatarUrl, setSavedAvatarUrl] = useState<string | null>(
    initialAvatarUrl
  )

  const [username, setUsername] = useState(initialUsername)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    initialAvatarUrl
  )
  const [avatarChanged, setAvatarChanged] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const isDirty =
    username.trim() !== savedUsername.trim() || avatarChanged

  function openFilePicker() {
    fileInputRef.current?.click()
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setErrorMessage(null)
    setSuccessMessage(null)

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setErrorMessage('Please choose a PNG, JPG, WebP, or GIF image.')
      return
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage('Image must be 5 MB or smaller.')
      return
    }

    setIsProcessingImage(true)
    try {
      const dataUrl = await resizeAvatarToDataUrl(file)
      setAvatarPreview(dataUrl)
      setAvatarChanged(true)
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not process the selected image.'
      )
    } finally {
      setIsProcessingImage(false)
    }
  }

  function handleRemoveAvatar() {
    setAvatarPreview(null)
    setAvatarChanged(savedAvatarUrl !== null)
    setErrorMessage(null)
    setSuccessMessage(null)
  }

  function handleReset() {
    setUsername(savedUsername)
    setAvatarPreview(savedAvatarUrl)
    setAvatarChanged(false)
    setErrorMessage(null)
    setSuccessMessage(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isDirty || isPending || isProcessingImage) return

    setErrorMessage(null)
    setSuccessMessage(null)

    startTransition(async () => {
      const result = await updateProfile({
        username,
        ...(avatarChanged ? { avatar: avatarPreview } : {}),
      })

      if (result.error) {
        setErrorMessage(result.error)
        return
      }

      if (result.data) {
        setSavedUsername(result.data.username)
        setSavedAvatarUrl(result.data.avatar_url)
        setUsername(result.data.username)
        setAvatarPreview(result.data.avatar_url)
        setAvatarChanged(false)
      }

      setSuccessMessage('Profile updated.')
      router.refresh()
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-[#223638] bg-[#142123]/80 p-6 sm:p-8"
    >
      <div className="space-y-1">
        <h2 className="font-display text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
          Profile Details
        </h2>
        <p className="text-xs text-[#8FA5A6]">
          Customize your profile picture and display name across Reelwatch.
        </p>
      </div>

      {/* Profile Picture Upload */}
      <div className="flex flex-col gap-5 border-y border-[#223638]/80 py-6 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={openFilePicker}
          disabled={isPending || isProcessingImage}
          aria-label="Upload profile picture"
          className="group relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#2EE59D]/65 bg-[#0D1617] shadow-[0_0_20px_-6px_rgba(46,229,157,0.45)] transition-colors hover:border-[#2EE59D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2EE59D] disabled:opacity-60"
        >
          {avatarPreview ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={avatarPreview}
              alt="Profile picture preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <UserIcon className="h-9 w-9 text-[#E6EFEF]/85" />
          )}

          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center bg-[#0D1617]/70 opacity-0 transition-opacity group-hover:opacity-100"
          >
            <CameraIcon className="h-6 w-6 text-[#2EE59D]" />
          </span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="sr-only"
          tabIndex={-1}
        />

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={isPending || isProcessingImage}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#2EE59D]/55 bg-[#1E8A63]/25 px-3.5 text-xs font-medium tracking-[0.1em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/45 hover:text-white disabled:opacity-50"
            >
              <ArrowUpTrayIcon className="h-4 w-4 text-[#2EE59D]" />
              <span>
                {isProcessingImage
                  ? 'Processing...'
                  : avatarPreview
                    ? 'Change Photo'
                    : 'Upload Photo'}
              </span>
            </button>

            {avatarPreview && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={isPending || isProcessingImage}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#223638] bg-[#0D1617]/80 px-3 text-xs font-medium tracking-[0.08em] text-[#8FA5A6] uppercase transition-colors hover:border-red-500/40 hover:text-red-300 disabled:opacity-50"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <p className="text-[11px] text-[#8FA5A6]">
            PNG, JPG, WebP, or GIF up to 5 MB. Automatically cropped to a
            square.
          </p>
        </div>
      </div>

      {/* Form Fields */}
      <div className="grid gap-5 sm:max-w-xl">
        <div className="space-y-1.5">
          <label
            htmlFor="profile-username"
            className="block text-[11px] font-medium tracking-[0.1em] text-[#8FA5A6] uppercase"
          >
            Username
          </label>
          <input
            id="profile-username"
            name="username"
            type="text"
            value={username}
            maxLength={30}
            required
            disabled={isPending}
            onChange={(e) => {
              setUsername(e.target.value)
              setErrorMessage(null)
              setSuccessMessage(null)
            }}
            className="h-10 w-full rounded-lg border border-[#223638] bg-[#0D1617]/90 px-3.5 text-sm text-[#E6EFEF] placeholder:text-[#8FA5A6]/60 transition-colors focus:border-[#2EE59D]/60 focus:outline-none disabled:opacity-60"
          />
          <p className="text-[11px] text-[#8FA5A6]">
            2–30 characters: letters, numbers, ., _, -
          </p>
        </div>

        <div className="space-y-1.5">
          <span className="block text-[11px] font-medium tracking-[0.1em] text-[#8FA5A6] uppercase">
            Email
          </span>
          <div className="flex h-10 w-full items-center rounded-lg border border-[#223638]/70 bg-[#0D1617]/40 px-3.5 text-sm text-[#8FA5A6]">
            <span className="truncate">{email ?? '—'}</span>
          </div>
          <p className="text-[11px] text-[#8FA5A6]/80">
            Read-only account email.
          </p>
        </div>
      </div>

      {/* Inline Feedback */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-200 sm:max-w-xl"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="inline-flex items-center gap-2 rounded-lg border border-[#2EE59D]/40 bg-[#1E8A63]/20 px-3.5 py-2 text-xs text-[#2EE59D]"
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={!isDirty || isPending || isProcessingImage}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-5 text-xs font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/60 hover:text-white hover:shadow-[0_0_18px_-5px_rgba(46,229,157,0.45)] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#2EE59D]/60 disabled:hover:bg-[#1E8A63]/35 disabled:hover:shadow-none"
        >
          {isPending ? 'Saving...' : 'Save Changes'}
        </button>

        {isDirty && (
          <button
            type="button"
            disabled={isPending || isProcessingImage}
            onClick={handleReset}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#223638] bg-[#0D1617]/80 px-4 text-xs font-medium tracking-[0.1em] text-[#8FA5A6] uppercase transition-colors hover:border-[#2EE59D]/40 hover:text-[#E6EFEF] disabled:opacity-50"
          >
            Reset
          </button>
        )}
      </div>
    </form>
  )
}
