import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

export function useOptimisticUpdate() {
  const queryClient = useQueryClient();

  const updateOptimistically = useCallback(
    <T>(
      queryKey: string | string[],
      updater: (oldData: T | undefined) => T,
      rollbackOnError = true
    ) => {
      const previousData = queryClient.getQueryData<T>(queryKey);
      
      // Optimistically update the data
      queryClient.setQueryData<T>(queryKey, updater);

      return {
        rollback: () => {
          if (rollbackOnError && previousData !== undefined) {
            queryClient.setQueryData<T>(queryKey, previousData);
          }
        },
        previousData
      };
    },
    [queryClient]
  );

  return { updateOptimistically };
}