import { ShieldCheck } from 'lucide-react';

import { PRIVACY_MESSAGES as M } from './privacy.constants';

/** Public privacy policy (Ley 1581 de 2012). Linked from the login page; shared with customers. */
export function PrivacyView() {
  return (
    <main className="pt-safe pb-safe min-h-dvh bg-surface px-4 py-10">
      <article className="mx-auto w-full max-w-2xl">
        <header className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <ShieldCheck className="h-7 w-7 text-primary" aria-hidden="true" />
          </span>
          <p className="font-display text-2xl font-bold tracking-tight text-primary">{M.brand}</p>
          <h1 className="mt-2 text-xl font-bold text-on-surface">{M.title}</h1>
          <p className="mt-1 text-xs font-medium text-on-surface-variant">{M.effective}</p>
        </header>

        <div className="rounded-3xl border border-surface-container-high bg-surface-container-lowest p-6 shadow-sm">
          <p className="text-sm leading-relaxed text-on-surface">{M.intro}</p>

          {M.sections.map((section) => (
            <section key={section.title} className="mt-6">
              <h2 className="mb-2 text-sm font-bold text-on-surface">{section.title}</h2>
              {'items' in section && section.items && (
                <ul className="mb-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-on-surface-variant">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {'paragraphs' in section &&
                section.paragraphs?.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mb-2 text-sm leading-relaxed text-on-surface-variant"
                  >
                    {paragraph}
                  </p>
                ))}
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
