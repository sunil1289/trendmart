import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { readFilters, writeFilters } from "../utils/productFilters";

export const useListingFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => readFilters(searchParams), [searchParams]);
  const update = useCallback(
    (patch) =>
      setSearchParams(
        (previous) => writeFilters({ ...readFilters(previous), ...patch }),
        { replace: true },
      ),
    [setSearchParams],
  );
  return [filters, update];
};