"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function NewsletterBanner() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    setStatus("loading");
    setMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("newsletter_subscribers")
        .insert({ email: trimmed });

      if (error) {
        if (error.code === "23505") {
          setStatus("success");
          setMessage("ALREADY ON THE DROP LIST — YOU'RE ALL SET.");
          setEmail("");
          return;
        }
        throw error;
      }

      setStatus("success");
      setMessage("LOCKED IN! EARLY ACCESS CODES HEADED YOUR WAY.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("ENTER A VALID EMAIL ADDRESS TO JOIN.");
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
      {/* Strict Contrast Rule: Lilac (#C06BF0) always pairs with Midnight Ink (#0A090D) bold text */}
      <div className="bg-lilac text-ink border-2 border-ink zs-shadow-md px-6 py-8 md:px-10 md:py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-ink leading-none">
            JOIN THE DROP LIST
          </h2>
          <p className="font-body text-sm font-semibold text-ink">
            Early access codes, restock alerts &amp; studio news. Zero spam.
          </p>
        </div>

        <div className="w-full lg:w-auto lg:min-w-[440px] space-y-2">
          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address for drop list"
              className="flex-1 h-12 px-4 bg-paper text-ink border-2 border-ink font-body text-sm placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-ink"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="h-12 px-7 bg-ink text-paper border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider hover:bg-obsidian transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              {status === "loading" ? "JOINING..." : "SUBSCRIBE"}
            </button>
          </form>

          {message && (
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
              {status === "error" ? "⚠ " : "✓ "}
              {message}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
