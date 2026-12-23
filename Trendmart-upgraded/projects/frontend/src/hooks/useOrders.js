import { orderService } from '../services/orderService'
import { useQuery } from '@tanstack/react-query'

export const useOrders = (userId) => {
  return useQuery({
    queryKey: ['userOrders', userId],
    queryFn: () => orderService.fetchOrders(),
    staleTime: 0,
    enabled: !!userId
  })
}

export const useOrderById = (orderId, options = {}) => {
  return useQuery({
    queryKey: ['userOrder', String(orderId)],
    queryFn: () => orderService.fetchOrderById(orderId),
    staleTime: 0,
    enabled: !!orderId,
    retry: false,
    ...options
  })
}
