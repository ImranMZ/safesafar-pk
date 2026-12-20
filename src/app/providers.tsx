"use client";

import { useEffect, type ReactNode } from "react";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { SyntheticProvider } from "@/lib/synthetic/provider";
import { DemoProvider, useDemo } from "@/lib/demo/workspace";

function MotionShell({ children }: { children: ReactNode }) {
  const { state } = useDemo();
  const reduce = state.prefs.reduceMotion;

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = reduce ? "true" : "false";
  }, [reduce]);

  return (
    <MotionConfig reducedMotion={reduce ? "always" : "user"}>
      {children}
    </MotionConfig>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <SyntheticProvider>
        <DemoProvider>
          <MotionShell>{children}</MotionShell>
        </DemoProvider>
      </SyntheticProvider>
    </LazyMotion>
  );
}
