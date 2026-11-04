const ROLE_LABELS: Record<string, string> = {
  Admin: 'Administrador',
  Cashier: 'Cajero',
  Kitchen: 'Cocina',
};

/** Label shown to the end user for a role name coming from the API. */
export function roleLabel(name: string): string {
  return ROLE_LABELS[name] ?? name;
}
