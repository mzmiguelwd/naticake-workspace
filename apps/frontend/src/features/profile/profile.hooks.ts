import { useRequest } from '../../hooks/useRequest';
import { profileApi } from './profile.api';
import { PROFILE_MESSAGES } from './profile.constants';
import type { UserProfile } from './profile.types';

/** The signed-in user's account. */
export function useProfile() {
  const {
    data: profile,
    isLoading,
    error,
    retry,
  } = useRequest<UserProfile>(() => profileApi.getProfile(), [], PROFILE_MESSAGES.loadFailed);

  return {
    profile,
    isLoading,
    error: error?.message ?? null,
    retry,
  };
}
