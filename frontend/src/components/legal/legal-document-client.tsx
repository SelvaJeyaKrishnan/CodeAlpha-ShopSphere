"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, Info, List } from "lucide-react";
import type { LegalDocument } from "@/data/legal";

export function LegalDocumentClient({ document: doc }: { document: LegalDocument }) {
  const router = useRouter();
  const [activeId, setActiveId] = useState<string>(doc.sections[0]?.id ?? "");

  useEffect(() => {
    const elements = doc.sections
      .map((section) => window.document.getElementById(section.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-96px 0px -65% 0px", threshold: 0 },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [doc.sections]);

  function handleBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  return (
    <main
      id="top"
      className="mx-auto max-w-[1440px] space-y-6 px-4 py-5 md:px-8 lg:space-y-8 lg:px-page-margin lg:py-8"
    >
      {/* Top Breadcrumb + Back Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link href="/" className="hover:text-deep-charcoal">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-deep-charcoal">{doc.title}</span>
        </nav>

        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-4 py-1.5 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>
      </div>

      {/* Prototype Legal Disclaimer Banner */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[8px] border border-electric-blue/25 bg-light-primary-container/60 px-4 py-3 text-body-sm text-light-on-primary-container"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-blue" aria-hidden="true" />
        <p>
          <span className="font-semibold">{doc.disclaimerLead}</span>{" "}
          {doc.disclaimerBody}
        </p>
      </div>

      {/* Title Block */}
      <header className="space-y-3 border-b border-light-outline-variant pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-full bg-light-surface-container-low px-3 py-1 text-label-sm text-deep-charcoal">
            Sample Legal Draft
          </span>
          <span className="text-body-sm text-light-on-surface-variant">
            Last updated: {doc.lastUpdated}
          </span>
        </div>

        <h1 className="text-display-lg-mobile font-bold text-deep-charcoal lg:text-display-lg">
          {doc.title}
        </h1>

        <p className="max-w-2xl text-body-md text-light-on-surface-variant text-pretty lg:text-body-lg">
          {doc.subtitle}
        </p>
      </header>

      {/* Mobile Collapsible Table of Contents */}
      <details className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4 lg:hidden">
        <summary className="flex cursor-pointer items-center justify-between text-title-md font-semibold text-deep-charcoal">
          <span className="inline-flex items-center gap-2">
            <List className="h-4 w-4 text-electric-blue" aria-hidden="true" />
            <span>Table of Contents ({doc.sections.length})</span>
          </span>
        </summary>
        <nav aria-label="Document sections" className="mt-3 space-y-1 border-t border-light-outline-variant pt-3">
          {doc.sections.map((section) => {
            const active = activeId === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={() => setActiveId(section.id)}
                className={
                  active
                    ? "block rounded-[6px] bg-light-primary-container px-3 py-2 text-body-sm font-semibold text-electric-blue"
                    : "block rounded-[6px] px-3 py-2 text-body-sm text-light-on-surface-variant hover:bg-warm-ivory hover:text-deep-charcoal"
                }
              >
                {section.number}. {section.title}
              </a>
            );
          })}
          <Link
            href={doc.crossLinkHref}
            className="mt-2 flex items-center gap-1.5 border-t border-light-outline-variant px-3 pt-3 text-label-md font-semibold text-electric-blue hover:underline"
          >
            <span>{doc.crossLinkLabel}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </nav>
      </details>

      {/* Main Split: Sticky TOC + Document Body */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Desktop Sticky TOC */}
        <aside
          aria-label="Table of Contents"
          className="hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 lg:sticky lg:top-24 lg:col-span-3 lg:block"
        >
          <div className="mb-3 flex items-center justify-between border-b border-light-outline-variant pb-3">
            <h2 className="text-title-md font-semibold text-deep-charcoal">
              Table of Contents
            </h2>
            <List className="h-4 w-4 text-light-on-surface-variant" aria-hidden="true" />
          </div>

          <nav aria-label="Document sections" className="space-y-0.5">
            {doc.sections.map((section) => {
              const active = activeId === section.id;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  aria-current={active ? "location" : undefined}
                  onClick={() => setActiveId(section.id)}
                  className={
                    active
                      ? "block rounded-[6px] bg-light-primary-container px-3 py-1.5 text-body-sm font-semibold text-electric-blue"
                      : "block rounded-[6px] px-3 py-1.5 text-body-sm text-light-on-surface-variant transition-colors hover:bg-warm-ivory hover:text-deep-charcoal"
                  }
                >
                  {section.number}. {section.title}
                </a>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-light-outline-variant pt-4">
            <Link
              href={doc.crossLinkHref}
              className="inline-flex items-center gap-1.5 text-label-md font-semibold text-electric-blue transition-opacity hover:opacity-80"
            >
              <span>{doc.crossLinkLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>

        {/* Document Content Card */}
        <article className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 lg:col-span-9 lg:p-10">
          <div className="max-w-3xl divide-y divide-light-surface-container-low">
            {doc.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`heading-${section.id}`}
                className="scroll-mt-24 py-6 first:pt-0 last:pb-2"
              >
                <h2
                  id={`heading-${section.id}`}
                  className="text-title-lg font-semibold text-deep-charcoal lg:text-headline-md"
                >
                  {section.number}. {section.title}
                </h2>
                <p className="mt-2.5 text-body-md leading-relaxed text-light-on-surface-variant text-pretty">
                  {section.contactEmail ? (
                    <>
                      {section.body.split(section.contactEmail)[0]}
                      <a
                        href={`mailto:${section.contactEmail}`}
                        className="font-medium text-electric-blue hover:underline"
                      >
                        {section.contactEmail}
                      </a>
                      {section.body.split(section.contactEmail)[1]}
                    </>
                  ) : (
                    section.body
                  )}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-light-outline-variant pt-6">
            <p className="text-body-sm text-light-on-surface-variant">
              Sample Prototype Document — Not legally reviewed · ShopSphere
            </p>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-4 py-1.5 text-label-md font-semibold text-deep-charcoal transition-colors hover:border-deep-charcoal"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
              <span>Back to top</span>
            </a>
          </div>
        </article>
      </div>
    </main>
  );
}
