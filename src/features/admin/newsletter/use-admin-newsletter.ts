import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  adminListSubscribers,
  adminDeleteSubscriber,
  type SubscribersQuery,
} from '@/lib/admin-api'

export const newsletterKeys = {
  all: ['admin', 'newsletter'] as const,
  list: (q: SubscribersQuery) => [...newsletterKeys.all, 'list', q] as const,
}

export function useAdminSubscribers(query: SubscribersQuery = {}) {
  return useQuery({
    queryKey: newsletterKeys.list(query),
    queryFn: () => adminListSubscribers(query),
  })
}

export function useDeleteSubscriber() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminDeleteSubscriber(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: newsletterKeys.all })
    },
  })
}
