import { useMemo } from 'react';

import { useRequest } from '../../hooks/useRequest';
import { catalogApi } from '../catalog/catalog.api';
import type { MenuProduct } from '../catalog/catalog.types';
import { POS_MESSAGES } from './pos.constants';

export type MenuSection = { id: number; name: string; products: MenuProduct[] };

export function useMenu() {
  return useRequest(() => catalogApi.getMenu(), [], POS_MESSAGES.menuLoadFailed);
}

/** The menu arrives ordered by category and name; this only groups it and applies the filter. */
export function useMenuSections(products: MenuProduct[], search: string): MenuSection[] {
  return useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const visible = query
      ? products.filter((product) => product.name.toLocaleLowerCase().includes(query))
      : products;
    const sections = new Map<number, MenuSection>();

    for (const product of visible) {
      const { id, name } = product.category;
      const section = sections.get(id) ?? { id, name, products: [] };
      section.products.push(product);
      sections.set(id, section);
    }

    return [...sections.values()];
  }, [products, search]);
}
