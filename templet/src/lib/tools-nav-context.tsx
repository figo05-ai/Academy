"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiRequest } from "./api";

export interface ToolsNavEntry {
  slug: string;
  label: string;
}

interface ToolsNavContextType {
  tools: ToolsNavEntry[];
  /** True once a successful catalogue fetch has completed. */
  loaded: boolean;
}

const ToolsNavContext = createContext<ToolsNavContextType>({ tools: [], loaded: false });

const CACHE_KEY = "academy_tools_nav_v1";
const CACHE_TTL_MS = 60_000;
const UPDATE_EVENT = "academy:tools-nav-updated";

interface CacheEntry {
  at: number;
  tools: ToolsNavEntry[];
}

let memoryCache: CacheEntry | null = null;

function readCache(): CacheEntry | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (!Array.isArray(parsed?.tools)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(entry: CacheEntry) {
  memoryCache = entry;
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // sessionStorage unavailable — keep the in-memory copy only.
  }
}

/** Clear the navbar catalogue cache after an admin creates/publishes a tool. */
export function invalidateToolsNavCache() {
  memoryCache = null;
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
}

interface PublicToolPayload {
  tools?: Array<{ slug?: string | null; title?: string | null; subtitle?: string | null }>;
}

/**
 * Keeps the navbar tools dropdown in sync with the tools that are actually
 * published in MySQL. The list is cached for a minute per tab so route changes
 * and reloads do not add a request every time; admin tool mutations invalidate
 * the cache explicitly (same tab) so a new tool appears immediately.
 */
export function ToolsNavProvider({ children }: { children: React.ReactNode }) {
  const [tools, setTools] = useState<ToolsNavEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const inFlight = useRef(false);

  const load = useCallback(async (force: boolean) => {
    const cached = memoryCache ?? readCache();
    if (!force && cached && Date.now() - cached.at < CACHE_TTL_MS) {
      memoryCache = cached;
      setTools(cached.tools);
      setLoaded(true);
      return;
    }
    if (inFlight.current) return;

    inFlight.current = true;
    try {
      const res = await apiRequest<PublicToolPayload>("/v1/tools", { cache: "no-store" });
      if (!res.ok) return;

      const next = (res.data?.tools ?? [])
        .filter((tool) => Boolean(tool.slug))
        .map((tool) => ({
          slug: tool.slug as string,
          label: tool.title || tool.subtitle || (tool.slug as string),
        }));

      setTools(next);
      setLoaded(true);
      if (next.length > 0) {
        writeCache({ at: Date.now(), tools: next });
      } else {
        memoryCache = null;
        try {
          sessionStorage.removeItem(CACHE_KEY);
        } catch {
          // ignore
        }
      }
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    load(false);
    const handleUpdate = () => load(true);
    window.addEventListener(UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(UPDATE_EVENT, handleUpdate);
  }, [load]);

  return <ToolsNavContext.Provider value={{ tools, loaded }}>{children}</ToolsNavContext.Provider>;
}

export function useToolsNav() {
  return useContext(ToolsNavContext);
}
