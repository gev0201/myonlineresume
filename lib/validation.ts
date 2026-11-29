// Validation shared by the forms and the API routes
import { splitPhone } from "./countryCodes";
import { GENDERS, MARITAL_STATUSES, type Role } from "./types";

export const PASSWORD_HINT =
  "At least 8 characters with uppercase and lowercase letters and a number";

export const validateEmail = (email: string): boolean =>
  email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/** E.164 number starting with one of the selectable country codes. */
export const validatePhone = (phone: string): boolean =>
  /^\+[1-9]\d{6,14}$/.test(phone) &&
  phone === splitPhone(phone).code + splitPhone(phone).number;

export const validatePassword = (password: string): boolean =>
  password.length >= 8 &&
  // bcrypt ignores everything after 72 bytes
  new TextEncoder().encode(password).length <= 72 &&
  /[A-Z]/.test(password) &&
  /[a-z]/.test(password) &&
  /[0-9]/.test(password);

export interface AccountInput {
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  username: string;
  address: string;
  occupationId: number | null;
  gradeId: number | null;
  company: string;
  birthDate: string;
  gender: string;
  maritalStatus: string;
}

export type ValidationErrors = Partial<
  Record<keyof AccountInput | "password" | "confirmPassword", string>
>;

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

export const toId = (value: unknown): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 32767 ? id : null;
};

export function parseAccount(body: Record<string, unknown>, role: Role): AccountInput {
  return {
    role,
    firstName: text(body.firstName),
    lastName: text(body.lastName),
    email: text(body.email).toLowerCase(),
    phone: text(body.phone).replace(/[\s()-]/g, ""),
    username: text(body.username).toLowerCase(),
    address: text(body.address),
    occupationId: toId(body.occupationId),
    gradeId: toId(body.gradeId),
    company: text(body.company),
    birthDate: text(body.birthDate),
    gender: text(body.gender),
    maritalStatus: text(body.maritalStatus),
  };
}

function validateBirthDate(value: string): boolean {
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(value) &&
    date.getTime() < Date.now()
  );
}

export function validateAccount(data: AccountInput): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!data.firstName || data.firstName.length > 100) errors.firstName = "First name is required";
  if (!data.lastName || data.lastName.length > 100) errors.lastName = "Last name is required";
  if (!validateEmail(data.email)) errors.email = "Please enter a valid email address";
  if (!validatePhone(data.phone)) errors.phone = "Please enter a valid phone number";
  if (data.address.length > 300) errors.address = "Address is too long";

  // An email-style username must be the user's own address, so that nobody
  // can claim somebody else's email as a login name.
  if (data.username.includes("@")) {
    if (data.username !== data.email) {
      errors.username = "An email username must match your email address";
    }
  } else if (!/^[a-z0-9]{3,30}$/.test(data.username)) {
    errors.username = "Use 3-30 letters and numbers, or your email address";
  }

  if (data.role === "candidate") {
    if (!data.occupationId) errors.occupationId = "Please select an occupation";
    if (!data.gradeId) errors.gradeId = "Please select a grade";
    if (data.birthDate && !validateBirthDate(data.birthDate)) {
      errors.birthDate = "Please enter a valid date";
    }
    if (data.gender && !GENDERS.some((g) => g.value === data.gender)) {
      errors.gender = "Invalid value";
    }
    if (data.maritalStatus && !MARITAL_STATUSES.some((m) => m.value === data.maritalStatus)) {
      errors.maritalStatus = "Invalid value";
    }
  } else if (data.company.length > 200) {
    errors.company = "Company name is too long";
  }

  return errors;
}

export function validateNewPassword(
  password: unknown,
  confirmPassword: unknown
): Pick<ValidationErrors, "password" | "confirmPassword"> {
  if (typeof password !== "string" || !validatePassword(password)) {
    return { password: PASSWORD_HINT };
  }
  return password === confirmPassword ? {} : { confirmPassword: "Passwords do not match" };
}

/** Parses a SERIAL id from a URL. */
export const toRowId = (value: string): number | null =>
  /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
