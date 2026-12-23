


import { useQuery } from "@tanstack/react-query";
import { categoryService } from "../services/categoryService";

export const useCategories = () =>
  useQuery({
    queryKey: ["categories"],
    queryFn: categoryService.fetchCategories,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: "always",
  });

export const useSubcategories = (gender) => {
  const query = useCategories();
  const subcategories = (query.data || [])
    .filter((category) => category.gender === gender)
    .flatMap((category) => category.subcategories);
  return { ...query, subcategories };
};