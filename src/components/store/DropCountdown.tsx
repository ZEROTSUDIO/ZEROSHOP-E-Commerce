"use client";

import { useEffect, useState } from "react";

interface DropCountdownProps {
  endsAt: string | null;
}

interface TimeLeft {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  ended: boolean;
}

function computeTimeLeft(targetMs: number): TimeLeft {
  const diff = Math.max(0, targetMs - Date.now());
  if (diff <= 0) {
    return { days: "00", hours: "00", minutes: "00", seconds: "00", ended: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    ended: false,
  };
}

export function DropCountdown({ endsAt }: DropCountdownProps) {
  const fallbackTarget = Date.now() + (2 * 86400 + 14 * 3600 + 36 * 60 + 9) * 1000;
  const targetMs = endsAt ? new Date(endsAt).getTime() : fallbackTarget;

  // Deterministic initial render to avoid SSR/client hydration mismatch
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: "--",
    hours: "--",
    minutes: "--",
    seconds: "--",
    ended: false,
  });

  useEffect(() => {
    const safeTarget = Number.isFinite(targetMs) ? targetMs : fallbackTarget;
    setTimeLeft(computeTimeLeft(safeTarget));

    const interval = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(safeTarget));
    }, 1000);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endsAt]);

  const boxes = [
    { value: timeLeft.days, label: "DAYS", short: "d" },
    { value: timeLeft.hours, label: "HRS", short: "h" },
    { value: timeLeft.minutes, label: "MIN", short: "m" },
    { value: timeLeft.seconds, label: "SEC", short: "s" },
  ];

  return (
    <div
      className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-[340px]"
      aria-label="Drop countdown timer"
    >
      {boxes.map((box) => (
        <div
          key={box.label}
          className="bg-midnight border-2 border-midnight-border px-2.5 py-3 text-center"
        >
          <div className="font-mono text-xl sm:text-2xl font-bold text-paper tabular-nums leading-none">
            {box.value}
            <span className="sm:hidden text-sm text-lilac">{box.short}</span>
          </div>
          <div className="hidden sm:block font-mono text-[10px] font-bold uppercase tracking-widest text-annot mt-1.5">
            {box.label}
          </div>
        </div>
      ))}
    </div>
  );
}
