import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { request } from "./trialApi";
import tr from "../../shared/tr.json";
const key = ["local", "trial"] as const;
export function useTrial() {
  const client = useQueryClient();
  const lock = useRef(false);
  const read = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => request("GET", signal),
    networkMode: "always",
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const write = useMutation({
    mutationFn: () => request("POST"),
    networkMode: "always",
    retry: false,
    onSuccess: (data) => {
      client.setQueryData(key, data);
    },
  });
  const error = write.error ?? read.error;
  const pending = read.isFetching || write.isPending;
  const action = async () => {
    if (lock.current || pending) return;
    lock.current = true;
    try {
      if (error || read.data !== null) {
        write.reset();
        await read.refetch();
      } else await write.mutateAsync();
    } catch {
      // Hata mutation durumunda saklanır. Yanıt kaybında sonraki eylem yalnız okur.
      return;
    } finally {
      lock.current = false;
    }
  };
  return {
    pending,
    saving: write.isPending,
    trial: read.data,
    error: error
      ? [tr.denied, tr.invalid].includes(error.message)
        ? error.message
        : tr.offline
      : null,
    action,
  };
}
