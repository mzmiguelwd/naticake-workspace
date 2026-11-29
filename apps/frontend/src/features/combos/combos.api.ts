import { request } from '../../lib/http';
import type { ComboItem, CreateComboPayload, UpdateComboPayload } from './combos.types';

const COMBOS_PATH = '/combos';

export const combosApi = {
  async list(options?: { onlyActive?: boolean }): Promise<ComboItem[]> {
    const query = options?.onlyActive ? '?onlyActive=true' : '';
    const res = await request<{ data: ComboItem[] }>(`${COMBOS_PATH}${query}`);
    return res.data;
  },

  async create(payload: CreateComboPayload): Promise<ComboItem> {
    const res = await request<{ data: ComboItem }>(COMBOS_PATH, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: string, payload: UpdateComboPayload): Promise<ComboItem> {
    const res = await request<{ data: ComboItem }>(`${COMBOS_PATH}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await request<void>(`${COMBOS_PATH}/${id}`, { method: 'DELETE' });
  },
};
