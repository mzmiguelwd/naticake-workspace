import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontCategory } from '../storefront.types';
import { categoryAnchor } from '../storefront.utils';

/** Sticky row of categories: jumps to each section of the menu. */
export function CategoryNav({ categories }: Readonly<{ categories: StorefrontCategory[] }>) {
  if (categories.length < 2) return null;

  return (
    <nav
      aria-label={M.menuNav}
      className="sticky top-0 z-20 border-b border-cocoa/10 bg-dough/90 backdrop-blur-md"
    >
      <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none] sm:px-8">
        {categories.map((category) => (
          <li key={category.id} className="shrink-0">
            <a
              href={`#${categoryAnchor(category.id)}`}
              className="inline-flex rounded-full border border-cocoa/20 px-4 py-2 text-sm font-semibold text-cocoa transition-colors hover:border-cocoa hover:bg-cocoa hover:text-milk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {category.name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
