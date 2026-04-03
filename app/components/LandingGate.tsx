"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";

/**
 * Si hay sesión, redirige a /buscar sin usar redirect() de servidor:
 * en vinext el NEXT_REDIRECT puede propagarse al cliente como error no capturado.
 */
export default function LandingGate({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && session) {
      router.replace("/buscar");
    }
  }, [isPending, session, router]);

  if (isPending) {
    return <div style={{ minHeight: "40vh" }} aria-busy="true" />;
  }

  if (session) {
    return null;
  }

  return <>{children}</>;
}
