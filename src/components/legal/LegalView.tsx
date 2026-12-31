"use client";

import Link from "next/link";
import { useSite } from "@/context/SiteContext";
import { LEGAL_DOCS, type LegalDoc } from "@/data/legal";

const linkCls = "font-semibold text-forest underline underline-offset-4 hover:text-forest-soft";

/** Shared layout for the Terms of Service and Privacy Policy pages. */
export default function LegalView({ doc }: { doc: LegalDoc }) {
  const { content, contactInfo: ci } = useSite();
  const others = LEGAL_DOCS.filter((d) => d.href !== doc.href);

  return (
    <article data-no-text-anim className="mx-auto max-w-3xl px-6 pt-28 pb-4 sm:px-8 lg:pt-32">
      <header className="border-b border-line pb-8">
        <h1 className="display text-4xl text-ink sm:text-5xl">{doc.title}</h1>
        {doc.effective && <p className="mt-4 text-sm text-mute">Effective Date: {doc.effective}</p>}
        {doc.intro.map((t) => (
          <p key={t} className="mt-4 text-base leading-relaxed text-body">
            {t}
          </p>
        ))}
      </header>

      {doc.sections.map((s, i) => (
        <div key={s.title} className="mt-10">
          <h2 className="text-xl font-bold tracking-[-0.01em] text-ink sm:text-2xl">
            {i + 1}. {s.title}
          </h2>
          {s.blocks.map((b, j) =>
            "list" in b ? (
              <ul key={j} className="mt-4 list-disc space-y-2.5 pl-5 text-base leading-relaxed text-body marker:text-forest">
                {b.list.map((li) => (
                  <li key={li.text}>
                    {li.lead && <strong className="text-ink">{li.lead} </strong>}
                    {li.text}
                  </li>
                ))}
              </ul>
            ) : (
              <p key={j} className={`mt-4 text-base leading-relaxed ${b.bold ? "font-semibold text-ink" : "text-body"}`}>
                {b.text}
              </p>
            ),
          )}
        </div>
      ))}

      {doc.showContact && (
        <address className="mt-4 space-y-1 text-base leading-relaxed text-body not-italic">
          <strong className="block text-ink">{content.brand.name}</strong>
          {ci.address && <span className="block">Business address: {ci.addressLine}</span>}
          {ci.phone && (
            <span className="block">
              Phone: <a href={ci.phoneHref || undefined} className={linkCls}>{ci.phone}</a>
            </span>
          )}
          {ci.email && (
            <span className="block">
              Email: <a href={ci.emailHref || undefined} className={linkCls}>{ci.email}</a>
            </span>
          )}
          <span className="block">
            Website: <a href="https://salemgolfzone.com/" className={linkCls}>https://salemgolfzone.com/</a>
          </span>
        </address>
      )}

      <nav aria-label="Related documents" className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-line pt-6 text-[15px]">
        {others.map((d) => (
          <Link key={d.href} href={d.href} className={linkCls}>
            {d.title}
          </Link>
        ))}
      </nav>
    </article>
  );
}
