"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  realtimeSocket,
  type RealtimeEventName,
} from "@/lib/realtime/mock-socket";

export function useRealtimeSync(params: {
  events: RealtimeEventName[];
  invalidateKeys: ReadonlyArray<ReadonlyArray<unknown>>;
  pollingMs?: number;
}) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubs = params.events.map((event) =>
      realtimeSocket.subscribe(event, () => {
        params.invalidateKeys.forEach((key) => {
          queryClient.invalidateQueries({ queryKey: [...key] });
        });
      }),
    );

    const polling =
      params.pollingMs && params.pollingMs > 0
        ? window.setInterval(() => {
            params.invalidateKeys.forEach((key) => {
              queryClient.invalidateQueries({ queryKey: [...key] });
            });
          }, params.pollingMs)
        : null;

    return () => {
      unsubs.forEach((unsub) => unsub());
      if (polling) {
        window.clearInterval(polling);
      }
    };
  }, [params.events, params.invalidateKeys, params.pollingMs, queryClient]);
}
