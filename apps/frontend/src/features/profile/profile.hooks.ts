import { useEffect, useState } from 'react';

import { ApiError } from '../../lib/http';
import { profileApi } from './profile.api';
import type { UserProfile } from './profile.types';

const PROFILE_ERROR_MESSAGE = 'No fue posible cargar tu perfil.';

function getProfileError(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return PROFILE_ERROR_MESSAGE;
}

export function useProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void profileApi
      .getProfile()
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch((err: unknown) => {
        if (active) setError(getProfileError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    profile,
    loading,
    error,
  };
}
