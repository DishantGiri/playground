"use client";

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";
import { MotionConfig } from "framer-motion";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextAuthSessionProvider>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </NextAuthSessionProvider>
  );
}
