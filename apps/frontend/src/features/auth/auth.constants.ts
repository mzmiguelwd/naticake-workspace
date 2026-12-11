const SECONDS_PER_MINUTE = 60;

/** Used when the server does not say how long to wait: it matches the login limiter window. */
export const DEFAULT_RETRY_AFTER_SECONDS = 15 * SECONDS_PER_MINUTE;

export const HTTP_TOO_MANY_REQUESTS = 429;
export const HTTP_UNAUTHORIZED = 401;
export const NETWORK_ERROR_STATUS = 0;

export const AUTH_API_PATH = '/api/auth';

export const LOGIN_ROUTE = '/login';
export const ROOT_ROUTE = '/';

/** Landing page of each role after signing in. */
export const LANDING_ROUTES = {
  admin: '/pos',
  dev: '/dev',
  kitchen: '/kitchen',
  cashier: '/pos',
} as const;

/** Names of the roles that have a landing page of their own. */
export const ROLE_NAMES = { kitchen: 'Kitchen', cashier: 'Cashier' } as const;

/** Messages shown to the end user (Spanish). */
export const AUTH_MESSAGES = {
  network: 'Sin conexión al servidor',
  loginFailed: 'No fue posible iniciar sesión',
  profileFailed: 'No fue posible cargar tu perfil',
  invalidSession: 'Sesión inválida',
  permissionsFailed: 'No pudimos cargar tus permisos.',
  tooManyAttempts: (minutes: number) => `Demasiados intentos. Espera ${minutes} minutos.`,
} as const;

/** Login screen (Spanish copy). */
export const LOGIN_MESSAGES = {
  internalUse: 'Uso interno',
  brand: 'Naticake',
  tagline: 'Sistema de gestión y POS',
  help: { line1: '¿Problemas para acceder?', line2: 'Contacta a un administrador.' },
  footer: (year: number) => `Naticake Pastelería · ${year}`,
  username: 'Usuario',
  usernamePlaceholder: 'Ingresa tu usuario',
  password: 'Contraseña',
  passwordPlaceholder: 'Ingresa tu contraseña',
  missingFields: 'Ingresa tu usuario y contraseña para continuar.',
  submitting: 'Ingresando…',
  submit: 'Iniciar sesión',
} as const;

export const retryMinutes = (retryAfterSeconds = DEFAULT_RETRY_AFTER_SECONDS): number =>
  Math.max(1, Math.ceil(retryAfterSeconds / SECONDS_PER_MINUTE));
