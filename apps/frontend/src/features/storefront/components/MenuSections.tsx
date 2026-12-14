import type { StorefrontCategory } from '../storefront.types';
import { categoryAnchor } from '../storefront.utils';
import { ProductTile } from './ProductTile';

/** One section per category, each with its products. */
export function MenuSections({ categories }: Readonly<{ categories: StorefrontCategory[] }>) {
  return (
    <div className="mx-auto max-w-6xl space-y-16 px-5 py-12 sm:px-8 sm:py-16">
      {categories.map((category) => (
        <section
          key={category.id}
          id={categoryAnchor(category.id)}
          aria-labelledby={`${categoryAnchor(category.id)}-title`}
          className="scroll-mt-20"
        >
          <h2
            data-reveal
            id={`${categoryAnchor(category.id)}-title`}
            className="mb-8 font-treat text-4xl text-primary sm:text-5xl"
          >
            {category.name}
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {category.products.map((product, index) => (
              <ProductTile key={product.id} product={product} index={index} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
