"use client";

import type { ChangeEvent } from "react";
import { useBuscarCompare } from "./BuscarCompareContext";

export default function BuscarCompareCheckbox({ profileId }: { profileId: number }) {
  const { ids, toggleId } = useBuscarCompare();
  const checked = ids.includes(profileId);

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    e.stopPropagation();
    toggleId(profileId);
  }

  return (
    <label
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      style={{
        flexShrink: 0,
        cursor: !checked && ids.length >= 3 ? "not-allowed" : "pointer",
        display: "flex",
        alignItems: "center",
        gap: "0.25rem",
        fontSize: "0.75rem",
        color: "var(--gray-600)",
        userSelect: "none",
      }}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={!checked && ids.length >= 3}
      />
      Comparar
    </label>
  );
}
