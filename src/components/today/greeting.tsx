"use client";

import { useSyncExternalStore } from "react";
import { greeting } from "@/lib/today/insights";

const noop = () => () => {};

/** Greets by the visitor's local hour; the server (UTC) renders a neutral line. */
export function Greeting({ name }: { name: string }) {
  const hour = useSyncExternalStore(noop, () => new Date().getHours(), () => -1);
  const hello = hour < 0 ? "Welcome back" : greeting(hour);
  return (
    <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-fg sm:text-[32px]">
      {hello}, {name}
    </h1>
  );
}

export function TodayDate() {
  const label = useSyncExternalStore(
    noop,
    () => new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }),
    () => "",
  );
  return <p className="mb-1.5 h-5 text-[13px] font-medium text-fg-3">{label}</p>;
}
