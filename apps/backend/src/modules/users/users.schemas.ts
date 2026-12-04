import { z } from 'zod';

import { MAX_PAGE } from '../../shared/http/pagination.js';
import {
  USER_EMAIL_MAX_LENGTH,
  USER_NAME_MAX_LENGTH,
  USER_PASSWORD_MAX_LENGTH,
  USER_PASSWORD_MIN_LENGTH,
  USER_STATUS_FILTERS,
  USERS_FIRST_PAGE,
} from './users.constants.js';

const USERNAME_PATTERN = /^[a-z0-9._-]+$/;
const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 50;

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  nameType: 'El nombre debe ser texto.',
  nameRequired: 'El nombre es obligatorio.',
  nameTooLong: `El nombre no puede superar los ${USER_NAME_MAX_LENGTH} caracteres.`,
  usernameType: 'El usuario debe ser texto.',
  usernameTooShort: `El usuario debe tener al menos ${USERNAME_MIN_LENGTH} caracteres.`,
  usernameTooLong: `El usuario no puede superar los ${USERNAME_MAX_LENGTH} caracteres.`,
  usernameInvalid: 'El usuario solo puede contener letras, números, puntos, guiones y guion bajo.',
  emailType: 'El correo debe ser texto.',
  emailInvalid: 'El correo no es válido.',
  emailTooLong: `El correo no puede superar los ${USER_EMAIL_MAX_LENGTH} caracteres.`,
  passwordType: 'La contraseña debe ser texto.',
  passwordTooShort: `La contraseña debe tener al menos ${USER_PASSWORD_MIN_LENGTH} caracteres.`,
  passwordTooLong: `La contraseña no puede superar los ${USER_PASSWORD_MAX_LENGTH} caracteres.`,
  idInvalid: 'El identificador no es válido.',
  roleInvalid: 'El cargo seleccionado no es válido.',
  pageInvalid: `La página debe ser un entero mayor o igual a ${USERS_FIRST_PAGE}.`,
  statusFilterInvalid: 'Selecciona un estado válido.',
  isActiveInvalid: 'El estado del usuario debe ser verdadero o falso.',
  emptyUpdate: 'Debes proporcionar al menos un campo para actualizar.',
} as const;

const idSchema = z.uuid(VALIDATION_MESSAGES.idInvalid);
const roleIdSchema = z.uuid(VALIDATION_MESSAGES.roleInvalid);

const nameSchema = z
  .string(VALIDATION_MESSAGES.nameType)
  .trim()
  .min(1, VALIDATION_MESSAGES.nameRequired)
  .max(USER_NAME_MAX_LENGTH, VALIDATION_MESSAGES.nameTooLong);

/** Usernames are stored lowercase, so the schema is the single place that normalizes them. */
const usernameSchema = z
  .string(VALIDATION_MESSAGES.usernameType)
  .trim()
  .toLowerCase()
  .min(USERNAME_MIN_LENGTH, VALIDATION_MESSAGES.usernameTooShort)
  .max(USERNAME_MAX_LENGTH, VALIDATION_MESSAGES.usernameTooLong)
  .regex(USERNAME_PATTERN, VALIDATION_MESSAGES.usernameInvalid);

/** Optional email normalized to lowercase; blank strings become null. */
const optionalEmailSchema = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? null : value),
  z
    .string(VALIDATION_MESSAGES.emailType)
    .trim()
    .toLowerCase()
    .pipe(
      z
        .email(VALIDATION_MESSAGES.emailInvalid)
        .max(USER_EMAIL_MAX_LENGTH, VALIDATION_MESSAGES.emailTooLong),
    )
    .nullable()
    .optional(),
);

/** Passwords are never trimmed or otherwise altered: they must be stored exactly as typed. */
const passwordSchema = z
  .string(VALIDATION_MESSAGES.passwordType)
  .min(USER_PASSWORD_MIN_LENGTH, VALIDATION_MESSAGES.passwordTooShort)
  .max(USER_PASSWORD_MAX_LENGTH, VALIDATION_MESSAGES.passwordTooLong);

export const userIdParamsSchema = z.object({ id: idSchema });

export const listUsersQuerySchema = z.object({
  page: z.coerce
    .number(VALIDATION_MESSAGES.pageInvalid)
    .int(VALIDATION_MESSAGES.pageInvalid)
    .min(USERS_FIRST_PAGE, VALIDATION_MESSAGES.pageInvalid)
    .max(MAX_PAGE, VALIDATION_MESSAGES.pageInvalid)
    .default(USERS_FIRST_PAGE),
  roleId: roleIdSchema.optional(),
  status: z.enum(USER_STATUS_FILTERS, VALIDATION_MESSAGES.statusFilterInvalid).optional(),
});

export const createUserSchema = z.strictObject({
  name: nameSchema,
  username: usernameSchema,
  email: optionalEmailSchema,
  password: passwordSchema,
  roleId: roleIdSchema,
});

export const updateUserSchema = z
  .strictObject({
    name: nameSchema.optional(),
    email: optionalEmailSchema,
    password: passwordSchema.optional(),
    roleId: roleIdSchema.optional(),
  })
  .refine(
    (input) =>
      input.name !== undefined ||
      input.email !== undefined ||
      input.password !== undefined ||
      input.roleId !== undefined,
    {
      message: VALIDATION_MESSAGES.emptyUpdate,
    },
  );

export const updateUserStatusSchema = z.strictObject({
  isActive: z.boolean(VALIDATION_MESSAGES.isActiveInvalid),
});
