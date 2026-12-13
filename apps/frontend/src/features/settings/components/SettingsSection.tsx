import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface SettingsSectionProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}

/** A settings card: icon, title, description and its form. */
export function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}: Readonly<SettingsSectionProps>) {
  return (
    <section className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm sm:p-5">
      <header className="mb-4 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-on-surface">{title}</h2>
          <p className="text-sm text-on-surface-variant">{description}</p>
        </div>
      </header>
      {children}
    </section>
  );
}
