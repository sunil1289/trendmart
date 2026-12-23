import { useQuery } from "@tanstack/react-query";
import { productService } from "../services/productService";

const STALE = 1000 * 30;

export const useProducts = (filters = {}, options = {}) => {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: () => productService.fetchProducts(filters),
    staleTime: STALE,
    ...options,
  });
};

export const useProductFilterOptions = (params = {}, options = {}) => {
  return useQuery({
    queryKey: ["productFilterOptions", params],
    queryFn: () => productService.fetchFilterOptions(params),
    staleTime: STALE * 4,
    ...options,
  });
};

export const useProduct = (id) => {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => productService.fetchProductById(id),
    staleTime: STALE,
    enabled: !!id,
    retry: false,
  });
};

export const useProductStock = (id) => {
  return useQuery({
    queryKey: ["productStock", id],
    queryFn: () => productService.fetchProductStockById(id),
    staleTime: STALE,
    enabled: !!id,
  });
};
