import { Field, OccupationOptions, fieldClass } from "@/components/ui/Field";
import { COUNTRY_CODES } from "@/lib/countryCodes";
import { GENDERS, MARITAL_STATUSES, type DictItem, type Occupation, type Role } from "@/lib/types";
import { MAX_FIELD, type ValidationErrors } from "@/lib/validation";

export interface AccountValues {
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  phoneNumber: string;
  username: string;
  address: string;
  occupationId: string;
  gradeId: string;
  company: string;
  birthDate: string;
  gender: string;
  maritalStatus: string;
}

export const EMPTY_ACCOUNT: AccountValues = {
  firstName: "",
  lastName: "",
  email: "",
  countryCode: COUNTRY_CODES[0].code,
  phoneNumber: "",
  username: "",
  address: "",
  occupationId: "",
  gradeId: "",
  company: "",
  birthDate: "",
  gender: "",
  maritalStatus: "",
};

/** Converts form values to the shape the API expects. The API checks the phone as typed. */
export const toAccountBody = ({ countryCode, phoneNumber, ...rest }: AccountValues) => ({
  ...rest,
  phone: countryCode + phoneNumber,
});

interface Props {
  role: Role;
  values: AccountValues;
  errors: ValidationErrors;
  occupations: Occupation[];
  grades: DictItem[];
  /** Adds the optional fields that are only available in settings. */
  showOptional?: boolean;
  onChange: (name: keyof AccountValues, value: string) => void;
}

export default function AccountFields({
  role,
  values,
  errors,
  occupations,
  grades,
  showOptional,
  onChange,
}: Props) {
  const bind = (name: keyof AccountValues, error?: string) => ({
    name,
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      onChange(name, e.target.value),
    className: fieldClass(error),
  });

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name" required error={errors.firstName}>
          <input {...bind("firstName", errors.firstName)} maxLength={MAX_FIELD} placeholder="Armen" required />
        </Field>
        <Field label="Last name" required error={errors.lastName}>
          <input {...bind("lastName", errors.lastName)} maxLength={MAX_FIELD} placeholder="Petrosyan" required />
        </Field>
      </div>

      <Field label="Email address" required error={errors.email}>
        <input {...bind("email", errors.email)} type="email" maxLength={MAX_FIELD} placeholder="armen@example.am" required />
      </Field>

      <div className="grid grid-cols-[1fr_1.4fr] gap-3">
        <Field label="Country code" required>
          <select {...bind("countryCode")}>
            {COUNTRY_CODES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Phone number" required error={errors.phone}>
          <input {...bind("phoneNumber", errors.phone)} type="tel" maxLength={MAX_FIELD} placeholder="55 123 456" required />
        </Field>
      </div>

      {role === "candidate" ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Occupation" required error={errors.occupationId}>
            <select {...bind("occupationId", errors.occupationId)} required>
              <option value="">Select...</option>
              <OccupationOptions occupations={occupations} />
            </select>
          </Field>
          <Field label="Grade / seniority" required error={errors.gradeId}>
            <select {...bind("gradeId", errors.gradeId)} required>
              <option value="">Select...</option>
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      ) : (
        <Field label="Company (optional)" error={errors.company}>
          <input {...bind("company", errors.company)} maxLength={MAX_FIELD} placeholder="Company name" />
        </Field>
      )}

      {showOptional && (
        <Field label="Address (optional)" error={errors.address}>
          <input {...bind("address", errors.address)} maxLength={300} placeholder="City, Country" />
        </Field>
      )}

      {showOptional && role === "candidate" && (
        <div>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Date of birth (optional)" error={errors.birthDate}>
              <input {...bind("birthDate", errors.birthDate)} type="date" />
            </Field>
            <Field label="Gender (optional)" error={errors.gender}>
              <select {...bind("gender", errors.gender)}>
                <option value="">Not specified</option>
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Marital status (optional)" error={errors.maritalStatus}>
              <select {...bind("maritalStatus", errors.maritalStatus)}>
                <option value="">Not specified</option>
                {MARITAL_STATUSES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="text-xs text-[var(--txt3)] mt-2">
            If you fill these in, recruiters can see your age, gender and marital status and filter by them
            while you have a public resume. They are never shown on the resume itself.
          </p>
        </div>
      )}

      <Field label="Username" required error={errors.username}>
        <input
          {...bind("username", errors.username)}
          maxLength={MAX_FIELD}
          placeholder="Letters and numbers, or your email"
          autoComplete="username"
          required
        />
      </Field>
    </>
  );
}
