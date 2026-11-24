import { request } from '../../lib/http';
import type { UserProfileResponse } from './profile.types';

const PROFILE_PATH = '/users/me';

export const profileApi = {
  getProfile: async () => {
    const response = await request<UserProfileResponse>(PROFILE_PATH);
    return response.user;
  },
};
