import { Calendar, Package, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../../../components/ui/Button';
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog';
import { FilterSelect } from '../../../../components/ui/FilterSelect';
import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { SearchInput } from '../../../../components/ui/SearchInput';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../../components/ui/states/ListSkeleton';
import { CURRENCY_SYMBOL } from '../../../../utils/currency';
import type { MenuProduct } from '../../../catalog/catalog.types';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { ManualDiscountsEditor } from '../../../orders/order-form/ManualDiscountsEditor';
import { DELIVERY_TEXT_MAX_LENGTH } from '../../../orders/order-form/order-form.constants';
import { useMenu, useMenuSections } from '../../pos.hooks';
import { CheckoutPayment } from '../checkout/CheckoutPayment';
import { BULK_ENTRY_MESSAGES as M } from './bulk-entry.constants';
import { BulkComboList } from './BulkComboList';
import { BulkDateSection } from './BulkDateSection';
import { BulkProductRow } from './BulkProductRow';
import { useBulkEntryForm } from './useBulkEntryForm';

const EMPTY_PRODUCTS: MenuProduct[] = [];
const SECTION_TITLE = 'text-xs font-bold uppercase tracking-wider text-on-surface-variant';

/** Manual tab: record a shift's sales at once, or the sales of a past day. */
export function BulkEntryTab() {
  const { data, isLoading, error, retry } = useMenu();
  const products = data ?? EMPTY_PRODUCTS;
  const form = useBulkEntryForm(products);
  const { draft, totals, isSubmitting } = form;
  const [search, setSearch] = useState('');
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const sections = useMenuSections(products, search);

  if (isLoading && !data) {
    return (
      <div className="mt-4 px-4">
        <ListSkeleton variant="media" rows={5} label={M.loading} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mt-4 px-4">
        <ErrorState message={error.message} onRetry={retry} />
      </div>
    );
  }

  return (
    <>
      <form
        noValidate
        onSubmit={(event) => void form.submit(event)}
        className="flex flex-col gap-5 pb-20 animate-in fade-in slide-in-from-right-2 duration-300"
      >
        <div className="mx-4 mt-2 flex items-start justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-4 py-3">
          <div>
            <p className="text-sm font-bold text-on-surface">{M.title}</p>
            <p className="mt-0.5 text-xs text-on-surface-variant">{M.autosaveNote}</p>
          </div>

          {form.hasDraft && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsClearConfirmOpen(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-error/25 bg-error/5 px-2.5 py-1.5 text-xs font-semibold text-error transition-colors hover:bg-error/10 active:scale-95 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{M.clear}</span>
            </button>
          )}
        </div>

        <BulkDateSection
          isPastDate={form.isPastDate}
          recordedAt={draft.recordedAt}
          disabled={isSubmitting}
          onToggle={form.toggleDateMode}
          onChange={draft.setRecordedAt}
        />

        {form.eventOptions.length > 0 && (
          <div className="px-4">
            <FilterSelect
              value={draft.selectedEventId}
              onChange={draft.setSelectedEventId}
              options={form.eventOptions}
              placeholder={M.noEvent}
              ariaLabel={M.eventLabel}
              icon={Calendar}
            />
          </div>
        )}

        <section className="space-y-3 px-4">
          <div className="flex items-center justify-between">
            <h2 className={SECTION_TITLE}>{M.productsTitle}</h2>
            {totals.units > 0 && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold tabular-nums text-primary">
                {M.units(totals.units)}
              </span>
            )}
          </div>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={M.searchPlaceholder}
            ariaLabel={M.searchLabel}
          />

          {sections.length === 0 ? (
            <EmptyState
              icon={Package}
              title={M.noProductsTitle}
              description={M.noProductsDescription}
            />
          ) : (
            <div className="space-y-4">
              {sections.map((section) => (
                <div key={section.id} className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    {section.name}
                  </p>
                  <div className="space-y-2">
                    {section.products.map((product) => (
                      <BulkProductRow
                        key={product.id}
                        product={product}
                        quantity={draft.quantities[product.id] ?? 0}
                        disabled={isSubmitting}
                        onChangeQuantity={draft.setQuantity}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {form.selection.items.length > 0 && (
          <>
            <section className="space-y-4 border-t border-surface-variant/20 px-4 pt-4">
              <h2 className={SECTION_TITLE}>{M.discountsTitle}</h2>

              {form.activeCombos.length > 0 && (
                <BulkComboList
                  combos={form.activeCombos}
                  quantities={draft.comboQuantities}
                  disabled={isSubmitting}
                  onChange={draft.setComboQuantity}
                />
              )}

              <ManualDiscountsEditor
                discounts={draft.discounts}
                maxTotalDiscount={totals.remainingSubtotal}
                onChange={draft.setDiscounts}
                disabled={isSubmitting}
              />

              <FormField id="bulk-notes" label={M.notes}>
                {(aria) => (
                  <input
                    id="bulk-notes"
                    type="text"
                    maxLength={DELIVERY_TEXT_MAX_LENGTH}
                    {...aria}
                    value={draft.notes}
                    disabled={isSubmitting}
                    onChange={(event) => draft.setNotes(event.target.value)}
                    placeholder={M.notesPlaceholder}
                    className={FORM_CONTROL_CLASS}
                  />
                )}
              </FormField>
            </section>

            <section className="space-y-3 px-4">
              <h2 className={SECTION_TITLE}>{M.paymentsTitle}</h2>
              <CheckoutPayment
                total={totals.total}
                payments={draft.payments}
                isUnpaid={form.isUnpaid}
                onChange={draft.setPayments}
                onUnpaidChange={form.setIsUnpaid}
              />
            </section>

            {form.submitError && (
              <div className="px-4">
                <InlineAlert message={form.submitError} />
              </div>
            )}

            <div className="px-4">
              <Button
                type="submit"
                className="h-12 w-full"
                disabled={isSubmitting || totals.total <= 0}
                isLoading={isSubmitting}
                loadingText={M.submitting}
              >
                {M.submit(`${CURRENCY_SYMBOL}${formatCatalogPrice(totals.total)}`)}
              </Button>
            </div>
          </>
        )}
      </form>

      {isClearConfirmOpen && (
        <ConfirmDialog
          title={M.clearTitle}
          description={M.clearDescription}
          confirmLabel={M.clearTitle}
          variant="danger"
          onConfirm={() => {
            form.reset();
            setIsClearConfirmOpen(false);
          }}
          onClose={() => setIsClearConfirmOpen(false)}
        />
      )}
    </>
  );
}
