export type ProfileRole = {
  id: string;
  name: string;
  systemRole: 'ADMIN' | 'DEV' | null;
};

export type UserProfile = {
  id: string;
  username: string;
  name: string;
  email: string | null;
  role: ProfileRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

export type UserProfileResponse = {
  user: UserProfile;
};
