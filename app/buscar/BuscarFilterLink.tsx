"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { buildBuscarFilterHref } from "@/lib/buscar-url";
import { useMergedBuscarFlat } from "./BuscarCompareContext";

type Patch = Record<string, string | undefined | null>;

export default function BuscarFilterLink({
  flat,
  patch,
  children,
  ...linkProps
}: {
  flat: Record<string, string | undefined>;
  patch: Patch;
  children: React.ReactNode;
} & Omit<ComponentProps<typeof Link>, "href">) {
  const merged = useMergedBuscarFlat(flat);
  const href = buildBuscarFilterHref(merged, patch);
  return (
    <Link href={href} {...linkProps}>
      {children}
    </Link>
  );
}
