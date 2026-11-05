export const USERS_PAGE_SIZE = 20;
export const USERS_FIRST_PAGE = 1;

export const USER_NAME_MAX_LENGTH = 100;
/** Maximum length of an email address according to RFC 5321. */
export const USER_EMAIL_MAX_LENGTH = 254;

export const USER_PASSWORD_MIN_LENGTH = 12;
/** Upper bound so a huge string cannot be used to make argon2 spend CPU. */
export const USER_PASSWORD_MAX_LENGTH = 128;

export const USER_STATUS_FILTERS = ['active', 'inactive'] as const;
