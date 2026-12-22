"use client";

import { useEffect, useRef } from "react";
import { API_BASE } from "./api";

/**
 * Subscribes to the backend Server-Sent Events stream (`/api/v1/events`)
 * and invokes `onEvent` whenever any matching topic updates in real time.
 * Reconnects automatically via native EventSource if the connection drops.
 */
export function useRealtimeEvents(
  topics: string[],
  onEvent: (topic: string) => void
) {
  const onEventRef = useRef(onEvent);
  const topicsKey = topics.slice().sort().join(",");

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof EventSource === "undefined") {
      return;
    }

    const allowed = new Set(topicsKey.split(",").filter(Boolean));
    let es: EventSource | null = null;

    try {
      es = new EventSource(`${API_BASE}/events`);
      es.addEventListener("update", (evt: MessageEvent) => {
        const topic = String(evt.data || "").trim();
        if (!topic) return;
        if (allowed.size === 0 || allowed.has(topic)) {
          onEventRef.current(topic);
        }
      });
    } catch {
      // Gracefully ignore if browser blocks EventSource.
    }

    return () => {
      if (es) {
        es.close();
      }
    };
  }, [topicsKey]);
}

