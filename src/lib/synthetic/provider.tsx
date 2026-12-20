"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getUniverse } from "./integrity";
import type { SyntheticUniverse } from "./types";

type SyntheticContextValue = {
  universe: SyntheticUniverse | null;
  errors: string[];
};

const SyntheticContext = createContext<SyntheticContextValue | null>(null);

export function SyntheticProvider({ children }: { children: ReactNode }) {
  const value = useMemo(() => getUniverse(), []);
  return <SyntheticContext.Provider value={value}>{children}</SyntheticContext.Provider>;
}

export function useSynthetic(): SyntheticContextValue {
  const context = useContext(SyntheticContext);
  if (!context) throw new Error("useSynthetic must be used inside SyntheticProvider.");
  return context;
}

export function useUniverse(): SyntheticUniverse {
  const { universe, errors } = useSynthetic();
  if (!universe) {
    throw new Error(errors[0] ?? "The synthetic dataset failed its integrity checks.");
  }
  return universe;
}
