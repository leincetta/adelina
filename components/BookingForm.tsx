"use client";

import { useState } from "react";
import { bookingSchema, type BookingFieldErrors } from "@/lib/booking-schema";
import { MediaFrame } from "@/components/MediaFrame";
import { siteConfig } from "@/lib/site-config";
import { toneForFlavor } from "@/lib/flavor-tone";
import type { Flavor } from "@/lib/types";
import { track } from "@/lib/analytics";

type Status = "idle" | "submitting" | "success" | "error";

const inputClasses =
  "w-full bg-transparent border-b border-content/25 py-3 text-content placeholder:text-content-dim/50 focus:outline-none focus:border-content transition-colors [color-scheme:light]";
const labelClasses = "text-small uppercase tracking-[0.02em] text-content-dim";

interface BookingFormProps {
  flavors: Flavor[];
  /** Flavor names to preselect, e.g. when arriving from a story's "Plan your gelato" button. */
  initialFlavors?: string[];
}

export function BookingForm({ flavors, initialFlavors = [] }: BookingFormProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<BookingFieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedFlavors, setSelectedFlavors] = useState<string[]>(
    initialFlavors.filter((name) => flavors.some((f) => f.name === name))
  );

  function toggleFlavor(name: string) {
    setSelectedFlavors((prev) =>
      prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name]
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const payload = {
      ...Object.fromEntries(formData.entries()),
      selectedFlavors,
    };

    const parsed = bookingSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors);
      return;
    }

    setStatus("submitting");

    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const json = await res.json();

      if (!res.ok) {
        setErrors(json.fieldErrors ?? {});
        setErrorMessage(json.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }

      track("generate_lead", { form: "booking", flavors: selectedFlavors.length });
      setStatus("success");
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="py-16 text-center">
        <p className="text-small uppercase tracking-[0.02em] text-content-dim">
          Sent
        </p>
        <h2 className="mt-4 text-display leading-tight">
          Thanks. I’ll write back soon.
        </h2>
        <p className="mt-4 text-content-dim max-w-md mx-auto">
          I read every message myself and usually reply within a couple of
          days. Then we start planning.
        </p>

        <div className="mt-10 pt-10 border-t border-content/10 max-w-sm mx-auto">
          <p className="text-small text-content-dim">
            In the meantime, see what we’ve been making.
          </p>
          <a
            href={siteConfig.instagram}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-4 inline-block text-small uppercase tracking-[0.02em] underline underline-offset-4 hover:text-content"
          >
            Follow {siteConfig.instagramHandle} &#8599;
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-10">
      <div className="grid gap-8 sm:grid-cols-2">
        <Field label="Name" error={errors.name?.[0]}>
          <input name="name" type="text" required className={inputClasses} />
        </Field>
        <Field label="Email" error={errors.email?.[0]}>
          <input name="email" type="email" required className={inputClasses} />
        </Field>
        <Field label="Phone (optional)" error={errors.phone?.[0]}>
          <input name="phone" type="tel" className={inputClasses} />
        </Field>
        <Field label="When" error={errors.eventDate?.[0]}>
          <input name="eventDate" type="date" required className={inputClasses} />
        </Field>
        <Field label="How many people" error={errors.headcount?.[0]}>
          <input
            name="headcount"
            type="number"
            min={1}
            required
            className={inputClasses}
          />
        </Field>
      </div>

      <Field label="What’s the occasion?" error={errors.notes?.[0]}>
        <textarea
          name="notes"
          rows={4}
          placeholder="Who’s coming, where, what you’re celebrating. Anything goes."
          className={inputClasses}
        />
      </Field>

      <fieldset>
        <legend className={labelClasses}>
          Flavors you like {selectedFlavors.length > 0 && `(${selectedFlavors.length} selected)`}
        </legend>
        <p className="mt-2 text-small text-content-dim">
          Pick a few, or none. We’ll decide together.
        </p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {flavors.map((flavor) => {
            const selected = selectedFlavors.includes(flavor.name);
            return (
              <button
                key={flavor._id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleFlavor(flavor.name)}
                className={`group text-left focus:outline-none ${
                  selected ? "" : "opacity-90 hover:opacity-100"
                }`}
              >
                <div
                  className={`relative rounded-sm ring-1 transition-all ${
                    selected
                      ? "ring-2 ring-cherry"
                      : "ring-content/15 group-hover:ring-content/40"
                  }`}
                >
                  <MediaFrame
                    src={flavor.heroImageUrl}
                    alt={flavor.name}
                    tone={toneForFlavor(flavor.slug)}
                    className="aspect-square"
                    sizes="(min-width: 640px) 20vw, 33vw"
                  />
                  <div
                    className={`absolute top-2 right-2 h-6 w-6 rounded-full border flex items-center justify-center transition-colors ${
                      selected
                        ? "bg-cherry border-cherry"
                        : "bg-surface/60 border-content/40"
                    }`}
                  >
                    {selected && (
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 8.5L6.2 11.5L13 4.5"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="text-content"
                        />
                      </svg>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-small uppercase tracking-[0.02em] text-content">
                  {flavor.name}
                </p>
              </button>
            );
          })}
        </div>

        {errors.selectedFlavors?.[0] && (
          <p className="mt-2 text-small uppercase text-cherry">{errors.selectedFlavors[0]}</p>
        )}
      </fieldset>

      <Field
        label="A flavor idea of your own?"
        error={errors.customFlavorRequest?.[0]}
      >
        <textarea
          name="customFlavorRequest"
          rows={2}
          placeholder="A fruit from home, a dessert you miss, a drink you love…"
          className={inputClasses}
        />
      </Field>

      <Field
        label="Anyone who can’t have something?"
        error={errors.dietaryRestrictions?.[0]}
      >
        <textarea
          name="dietaryRestrictions"
          rows={3}
          placeholder="Allergies, dairy-free guests, etc."
          className={inputClasses}
        />
      </Field>


      {errorMessage && (
        <p className="text-small text-cherry" role="alert">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="text-small uppercase tracking-[0.02em] bg-content text-surface px-8 py-4 hover:opacity-80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {status === "submitting" ? "Sending…" : "Let’s talk"}
      </button>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className={labelClasses}>{label}</span>
      <div className="mt-2">{children}</div>
      {error && <p className="mt-1.5 text-small uppercase text-cherry">{error}</p>}
    </label>
  );
}
