import { useQuery } from '@tanstack/react-query'
import { config } from '@/config'

export interface ProfilePublic {
  name: string
  role: string
  tagline: string
  bio: string | null
  github: string | null
  linkedin: string | null
  email: string | null
  twitter_handle: string | null
}

async function fetchProfile(): Promise<ProfilePublic> {
  const res = await fetch(`${config.apiBase}/api/v1/settings/profile`, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error('Failed to load profile')
  return res.json() as Promise<ProfilePublic>
}

/** Fetch the site owner's public profile from the API. */
export function useProfile() {
  return useQuery<ProfilePublic>({
    queryKey: ['profile'],
    queryFn: fetchProfile,
    staleTime: 5 * 60_000,   // 5 minutes — profile changes rarely
    gcTime: 10 * 60_000,
  })
}
