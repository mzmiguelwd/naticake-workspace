import { useRequest } from '../../hooks/useRequest';
import { profileApi } from './profile.api';
import type { UserProfile } from './profile.types';

const PROFILE_ERROR_MESSAGE = 'No fue posible cargar tu perfil.';

export function useProfile() {
  const {
    data: profile,
    isLoading,
    error,
    retry,
  } = useRequest<UserProfile>(() => profileApi.getProfile(), [], PROFILE_ERROR_MESSAGE);

  return {
    profile,
    isLoading,
    error: error?.message ?? null,
    retry,
  };
}
