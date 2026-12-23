"use client";

import { useState, type FormEvent } from "react";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setError("Please enter your email address.");
      setSubmittedEmail(null);
      return;
    }

    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Please enter a valid email address (e.g., name@example.com).");
      setSubmittedEmail(null);
      return;
    }

    setError(null);
    setSubmittedEmail(trimmed);
    setEmail("");
  }

  return (
    <div className="space-y-2.5">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex items-stretch gap-2"
      >
        <input
          type="email"
          name="newsletter-email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError(null);
          }}
          aria-label="Email address"
          aria-invalid={error ? "true" : undefined}
          aria-describedby={
            error
              ? "newsletter-error"
              : submittedEmail
                ? "newsletter-success"
                : undefined
          }
          placeholder="Enter your email address"
          className="min-w-0 flex-1 rounded-[8px] border border-dark-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 text-body-sm text-deep-charcoal placeholder:text-light-on-surface-variant focus:border-electric-blue focus:outline-none focus:ring-1 focus:ring-electric-blue"
        />
        <button
          type="submit"
          className="shrink-0 rounded-[8px] bg-electric-blue px-4 py-2.5 text-label-lg font-semibold text-light-on-primary transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
        >
          Subscribe
        </button>
      </form>

      {error && (
        <p
          id="newsletter-error"
          role="alert"
          className="text-body-sm text-[#FF9B9B]"
        >
          {error}
        </p>
      )}

      {submittedEmail && (
        <p
          id="newsletter-success"
          role="status"
          className="text-body-sm text-champagne-gold"
        >
          Thanks for subscribing ({submittedEmail}). Demo preview only — no emails are sent.
        </p>
      )}
    </div>
  );
}
