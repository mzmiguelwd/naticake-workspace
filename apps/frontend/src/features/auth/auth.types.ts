export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: {
    id: string;
    name: string;
    systemRole: 'ADMIN' | 'DEV' | null;
  };
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

export interface ApiErrorResponse {
  error?: {
    code?: string;
    message?: string;
  };
}
