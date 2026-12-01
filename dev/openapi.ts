// API description shown at /api-docs. Update it together with the routes in app/api.
// DEVELOPMENT ONLY: this must never be deployed. The route.dev.ts files that use it
// are routes only in "next dev" (see next.config.ts).
import { COUNTRY_CODES } from "@/lib/countryCodes";
import { SOURCE_HOSTS } from "@/lib/jobs/search";
import { GENDERS, MARITAL_STATUSES, MAX_RESUMES, VISIBILITIES } from "@/lib/types";
import { MAX_FIELD, PASSWORD_HINT } from "@/lib/validation";

type Json = Record<string, unknown>;

const ref = (name: string): Json => ({ $ref: `#/components/schemas/${name}` });
const values = (options: readonly { value: string }[]) => options.map((o) => o.value);

const json = (schema: Json, example?: unknown): Json => ({
  "application/json": example === undefined ? { schema } : { schema, example },
});

const body = (schema: string, example?: unknown): Json => ({
  required: true,
  content: json(ref(schema), example),
});

const success = (description: string): Json => ({ description, content: json(ref("Success")) });

const error = (description: string, message: string): Json => ({
  description,
  content: json(ref("Error"), { success: false, message }),
});

const SERVER_ERROR = error("Server error", "Something went wrong. Please try again.");
const SIGN_IN = error("Not signed in", "Please sign in.");
const FORBIDDEN = error("Wrong account type, or a new password must be set first", "You do not have access to this.");

const SIGNED_IN: Json[] = [{ session: [] }];
const PUBLIC: Json[] = [];

const monthField = (description: string, example: string): Json => ({
  type: "string",
  pattern: "^((0[1-9]|1[0-2])\\.(19|20)\\d{2})?$",
  description,
  example,
});

const accountProperties: Json = {
  firstName: { type: "string", minLength: 1, maxLength: MAX_FIELD, example: "Armen" },
  lastName: { type: "string", minLength: 1, maxLength: MAX_FIELD, example: "Petrosyan" },
  email: { type: "string", format: "email", maxLength: MAX_FIELD, example: "armen@example.am" },
  phone: {
    type: "string",
    description: `E.164 number with one of ${COUNTRY_CODES.length} supported country codes. Spaces, dashes, dots and brackets are removed; anything else is rejected.`,
    example: "+37455123456",
  },
  username: {
    type: "string",
    maxLength: MAX_FIELD,
    description: "3-50 letters and digits, or the account's own email address. Not case sensitive: stored in lower case.",
    example: "armen",
  },
  occupationId: {
    type: ["integer", "null"],
    description: "Occupations.Id. Required for candidates, ignored for recruiters.",
    example: 1,
  },
  gradeId: {
    type: ["integer", "null"],
    description:
      "Required for candidates: 1 Intern / Trainee, 2 Junior, 3 Middle, 4 Senior, 5 Lead, 6 Manager, 7 Director / Executive.",
    example: 3,
  },
  company: { type: "string", maxLength: MAX_FIELD, description: "Recruiters only, optional.", example: "" },
};

const resumeExample = {
  title: "QA Lead",
  visibility: "private",
  occupationId: 1,
  summary: "Ten years of experience in software testing.",
  experience: [
    { Role: "QA Lead", Company: "Example LLC", StartFrom: "05.2020", Till: null, Responsibilities: ["Test planning"] },
  ],
  education: [{ EducInstitution: "YSU", Occupation: "Informatics", Place: "Yerevan", From: "09.2005", Till: "06.2010" }],
  skills: [{ Postman: 3 }],
  certificates: ["ISTQB Foundation"],
  languages: [{ LanguageId: 1, LevelId: 5 }],
  hobbies: "Chess",
};

const schemas: Json = {
  Success: {
    type: "object",
    required: ["success"],
    properties: { success: { const: true } },
    additionalProperties: false,
  },
  Redirect: {
    type: "object",
    required: ["success", "redirectTo"],
    properties: {
      success: { const: true },
      redirectTo: { enum: ["/my-resumes", "/candidates", "/change-password", "/sign-in?registered=true"], description: "Page to open next." },
    },
    additionalProperties: false,
  },
  Error: {
    type: "object",
    required: ["success", "message"],
    properties: { success: { const: false }, message: { type: "string" } },
    additionalProperties: false,
  },
  ValidationError: {
    type: "object",
    required: ["success", "errors"],
    properties: {
      success: { const: false },
      errors: { type: "object", description: "Message for each invalid field.", additionalProperties: { type: "string" } },
    },
    additionalProperties: false,
  },
  Health: {
    type: "object",
    required: ["status", "database"],
    properties: {
      status: { enum: ["healthy", "unhealthy"] },
      database: {
        type: "object",
        required: ["connected"],
        properties: {
          connected: { type: "boolean" },
          currentTime: { type: "string", format: "date-time" },
          tables: { type: "object", additionalProperties: { type: "boolean" } },
        },
        additionalProperties: false,
      },
    },
    additionalProperties: false,
  },
  RegisterRequest: {
    type: "object",
    required: ["role", "firstName", "lastName", "email", "phone", "username", "password", "confirmPassword"],
    properties: {
      role: { enum: ["candidate", "recruiter"] },
      ...accountProperties,
      password: { type: "string", format: "password", minLength: 8, maxLength: MAX_FIELD, description: `${PASSWORD_HINT}. At most 72 bytes.` },
      confirmPassword: { type: "string", format: "password" },
    },
  },
  LoginRequest: {
    type: "object",
    required: ["identifier", "password"],
    properties: {
      identifier: { type: "string", description: `Username or email, not case sensitive. At most ${MAX_FIELD} characters without surrounding spaces.` },
      password: { type: "string", format: "password", maxLength: MAX_FIELD, description: "Permanent or temporary password." },
    },
  },
  ForgotPasswordRequest: {
    type: "object",
    required: ["email"],
    properties: { email: { type: "string", format: "email" } },
  },
  ChangePasswordRequest: {
    type: "object",
    required: ["newPassword", "confirmPassword"],
    properties: {
      currentPassword: {
        type: "string",
        format: "password",
        description: "Not needed after signing in with a temporary password.",
      },
      newPassword: { type: "string", format: "password", minLength: 8, maxLength: MAX_FIELD, description: `${PASSWORD_HINT}.` },
      confirmPassword: { type: "string", format: "password" },
    },
  },
  AccountRequest: {
    type: "object",
    required: ["firstName", "lastName", "email", "phone", "username"],
    description: "Replaces all fields: optional fields that are left out are cleared.",
    properties: {
      ...accountProperties,
      address: { type: "string", maxLength: 300, example: "Yerevan, Armenia" },
      birthDate: { type: "string", description: "Candidates only: YYYY-MM-DD, or empty.", example: "1990-05-20" },
      gender: { enum: ["", ...values(GENDERS)], description: "Candidates only." },
      maritalStatus: { enum: ["", ...values(MARITAL_STATUSES)], description: "Candidates only." },
    },
  },
  AccountDeleteRequest: {
    type: "object",
    required: ["email"],
    properties: { email: { type: "string", description: "Email of the signed-in account, not case sensitive." } },
  },
  Experience: {
    type: "object",
    required: ["Role", "StartFrom"],
    properties: {
      Role: { type: "string", minLength: 1, maxLength: 200 },
      Company: { type: "string", maxLength: 200 },
      StartFrom: { ...monthField("MM.YYYY", "05.2020"), minLength: 7 },
      Till: { ...monthField("MM.YYYY, or null for the current job", "11.2025"), type: ["string", "null"] },
      Responsibilities: { type: "array", maxItems: 50, items: { type: "string", maxLength: 500 } },
    },
  },
  Education: {
    type: "object",
    required: ["EducInstitution"],
    properties: {
      EducInstitution: { type: "string", minLength: 1, maxLength: 200 },
      Occupation: { type: "string", maxLength: 200, description: "Degree or occupation." },
      Place: { type: "string", maxLength: 200 },
      From: monthField("MM.YYYY, or empty", "09.2005"),
      Till: monthField("MM.YYYY, or empty", "06.2010"),
    },
  },
  ResumeRequest: {
    type: "object",
    required: ["title", "visibility"],
    description: "Longer texts and lists are cut to the maximum. An update replaces the whole resume.",
    properties: {
      title: { type: "string", minLength: 1, maxLength: 150 },
      visibility: {
        enum: values(VISIBILITIES),
        description: "private: only the owner. link: anyone with the link. public: also listed and visible to recruiters.",
      },
      occupationId: { type: ["integer", "null"], description: "Occupations.Id" },
      summary: { type: "string", maxLength: 5000 },
      experience: { type: "array", maxItems: 50, items: ref("Experience") },
      education: { type: "array", maxItems: 30, items: ref("Education") },
      skills: {
        type: "array",
        maxItems: 100,
        description: "One entry per object: skill name and SkillsLevelDict.Id.",
        items: { type: "object", minProperties: 1, maxProperties: 1, additionalProperties: { type: "integer" } },
      },
      certificates: { type: "array", maxItems: 50, items: { type: "string", maxLength: 500 } },
      languages: {
        type: "array",
        maxItems: 6,
        description: "Each language once.",
        items: {
          type: "object",
          required: ["LanguageId", "LevelId"],
          properties: {
            LanguageId: { type: "integer", description: "LanguageDicts.Id" },
            LevelId: { type: "integer", description: "LanguageLevelDict.Id" },
          },
        },
      },
      hobbies: { type: "string", maxLength: 2000 },
    },
  },
  ApplicationRequest: {
    type: "object",
    required: ["url", "title"],
    properties: {
      url: {
        type: "string",
        format: "uri",
        maxLength: 600,
        description: "https link. With a source, it must belong to that source's website.",
      },
      title: { type: "string", minLength: 1, maxLength: 200 },
      company: { type: "string", maxLength: 200 },
      location: { type: "string", maxLength: 200 },
      source: {
        enum: Object.keys(SOURCE_HOSTS),
        description: "Job board of a vacancy found in Search Job. Leave out for a job added by hand.",
      },
    },
  },
  ApplicationDeleteRequest: {
    type: "object",
    required: ["url"],
    properties: { url: { type: "string", description: "Link of the job to remove." } },
  },
};

const idParameter: Json = {
  name: "id",
  in: "path",
  required: true,
  description: "Resume id",
  schema: { type: "integer", minimum: 1 },
};

const invalidResume = error("Invalid resume", "Please give your resume a title.");
const resumeNotFound = error("No such resume, or it belongs to somebody else", "Resume not found.");

const paths: Json = {
  "/api/auth/register": {
    post: {
      tags: ["Authentication"],
      operationId: "register",
      summary: "Create an account",
      description:
        "Also signs in: sets the session cookie. If that fails, the account is still created and redirectTo is the sign-in page.",
      security: PUBLIC,
      requestBody: body("RegisterRequest", {
        role: "candidate",
        firstName: "Armen",
        lastName: "Petrosyan",
        email: "armen@example.am",
        phone: "+37455123456",
        username: "armen",
        occupationId: 1,
        gradeId: 3,
        password: "",
        confirmPassword: "",
      }),
      responses: {
        201: {
          description: "Account created and signed in",
          headers: { "Set-Cookie": { description: "Session cookie (HttpOnly)", schema: { type: "string" } } },
          content: json(ref("Redirect"), { success: true, redirectTo: "/my-resumes" }),
        },
        400: {
          description: "Invalid or already registered values, or a missing account type",
          content: json(
            { oneOf: [ref("ValidationError"), ref("Error")] },
            { success: false, errors: { email: "Email already registered" } }
          ),
        },
        500: SERVER_ERROR,
      },
    },
  },
  "/api/auth/login": {
    post: {
      tags: ["Authentication"],
      operationId: "login",
      summary: "Sign in",
      description:
        "Sets the session cookie, which is valid for 7 days. A temporary password works once; after that, only changing the password and signing out are allowed.",
      security: PUBLIC,
      requestBody: body("LoginRequest", { identifier: "armen", password: "" }),
      responses: {
        200: {
          description: "Signed in",
          headers: { "Set-Cookie": { description: "Session cookie (HttpOnly)", schema: { type: "string" } } },
          content: json(ref("Redirect"), { success: true, redirectTo: "/my-resumes" }),
        },
        400: error("Missing or too long values", "Username or email and password are required"),
        401: error("Wrong username, email or password", "Invalid username, email or password"),
        403: error("Account is deactivated", "Account is deactivated. Please contact support."),
        500: SERVER_ERROR,
      },
    },
  },
  "/api/auth/logout": {
    post: {
      tags: ["Authentication"],
      operationId: "logout",
      summary: "Sign out",
      description: "Ends the session. Also succeeds without one.",
      security: PUBLIC,
      responses: { 200: success("Signed out"), 500: SERVER_ERROR },
    },
  },
  "/api/auth/forgot-password": {
    post: {
      tags: ["Authentication"],
      operationId: "forgotPassword",
      summary: "Request a temporary password",
      description:
        "Sends a real email. The temporary password works once, for 24 hours. At most 3 requests per address in 7 days. The answer is the same for unknown addresses, and does not depend on the delivery: the email is sent after the answer.",
      security: PUBLIC,
      requestBody: body("ForgotPasswordRequest", { email: "armen@example.am" }),
      responses: {
        200: success("Accepted; an email is sent if the account exists"),
        400: error("Invalid email", "Please provide a valid email address."),
        429: error("Too many requests", "You can reset your password at most 3 times in 7 days. Please try again later."),
        500: SERVER_ERROR,
      },
    },
  },
  "/api/auth/change-password": {
    post: {
      tags: ["Authentication"],
      operationId: "changePassword",
      summary: "Set a new password",
      description: "Ends all other sessions and sends a confirmation email.",
      security: SIGNED_IN,
      requestBody: body("ChangePasswordRequest", { currentPassword: "", newPassword: "", confirmPassword: "" }),
      responses: {
        200: { description: "Password changed", content: json(ref("Redirect"), { success: true, redirectTo: "/my-resumes" }) },
        400: error("Wrong current password or invalid new password", "Current password is incorrect."),
        401: SIGN_IN,
        500: SERVER_ERROR,
      },
    },
  },
  "/api/account": {
    put: {
      tags: ["Account"],
      operationId: "updateAccount",
      summary: "Update your account",
      description: "For candidates and recruiters. The account type cannot be changed.",
      security: SIGNED_IN,
      requestBody: body("AccountRequest"),
      responses: {
        200: success("Saved"),
        400: {
          description: "Invalid or already registered values, or a body that is not a JSON object",
          content: json({ oneOf: [ref("ValidationError"), ref("Error")] }, { success: false, errors: { username: "Username already taken" } }),
        },
        401: SIGN_IN,
        403: FORBIDDEN,
        500: SERVER_ERROR,
      },
    },
    delete: {
      tags: ["Account"],
      operationId: "deleteAccount",
      summary: "Delete your account",
      description:
        "For candidates and recruiters. Permanently deletes the account with its resumes, applied jobs and sessions, and signs out. Cannot be undone.",
      security: SIGNED_IN,
      requestBody: body("AccountDeleteRequest", { email: "armen@example.am" }),
      responses: {
        200: success("Deleted"),
        400: error("The email does not match", "Please enter the email address of your account."),
        401: SIGN_IN,
        403: FORBIDDEN,
        500: SERVER_ERROR,
      },
    },
  },
  "/api/resumes": {
    post: {
      tags: ["Resumes"],
      operationId: "createResume",
      summary: "Create a resume",
      description: `Candidates only, up to ${MAX_RESUMES} resumes.`,
      security: SIGNED_IN,
      requestBody: body("ResumeRequest", resumeExample),
      responses: {
        201: success("Created"),
        400: invalidResume,
        401: SIGN_IN,
        403: FORBIDDEN,
        409: error("Limit reached", `You can save up to ${MAX_RESUMES} resumes.`),
        500: SERVER_ERROR,
      },
    },
  },
  "/api/resumes/{id}": {
    put: {
      tags: ["Resumes"],
      operationId: "updateResume",
      summary: "Update your resume",
      description: "Candidates only.",
      security: SIGNED_IN,
      parameters: [idParameter],
      requestBody: body("ResumeRequest", resumeExample),
      responses: {
        200: success("Saved"),
        400: invalidResume,
        401: SIGN_IN,
        403: FORBIDDEN,
        404: resumeNotFound,
        500: SERVER_ERROR,
      },
    },
    delete: {
      tags: ["Resumes"],
      operationId: "deleteResume",
      summary: "Delete your resume",
      description: "Candidates only. Cannot be undone.",
      security: SIGNED_IN,
      parameters: [idParameter],
      responses: { 200: success("Deleted"), 401: SIGN_IN, 403: FORBIDDEN, 404: resumeNotFound, 500: SERVER_ERROR },
    },
  },
  "/{slug}/pdf": {
    get: {
      tags: ["Resumes"],
      operationId: "downloadResumePdf",
      summary: "Download a resume as PDF",
      description: "For any signed-in user who may see the resume. Private resumes are limited to their owner.",
      security: SIGNED_IN,
      parameters: [
        {
          name: "slug",
          in: "path",
          required: true,
          description: "Last part of the resume's web address",
          schema: { type: "string" },
          example: "armen-petrosyan-1-a3f9c21b",
        },
      ],
      responses: {
        200: {
          description: "PDF file",
          headers: { "Content-Disposition": { description: "Suggested file name", schema: { type: "string" } } },
          content: { "application/pdf": { schema: { type: "string", format: "binary" } } },
        },
        401: SIGN_IN,
        403: error("A new password must be set first", "Please set a new password first."),
        404: error("No such resume, or it is private", "Resume not found."),
        500: SERVER_ERROR,
      },
    },
  },
  "/api/applications": {
    post: {
      tags: ["Job applications"],
      operationId: "addApplication",
      summary: "Mark a job as applied",
      description: "Candidates only. Marking the same vacancy again is accepted; adding the same job by hand again is not.",
      security: SIGNED_IN,
      requestBody: body("ApplicationRequest", {
        url: "https://staff.am/en/jobs/example",
        title: "QA engineer",
        company: "Example LLC",
        location: "Yerevan",
      }),
      responses: {
        200: success("Marked as applied"),
        400: error("Invalid link or title", "Please enter a valid link starting with https://"),
        401: SIGN_IN,
        403: FORBIDDEN,
        409: error("Already in the list, or the list is full", "This job is already in your list."),
        500: SERVER_ERROR,
      },
    },
    delete: {
      tags: ["Job applications"],
      operationId: "removeApplication",
      summary: "Remove the applied mark",
      description: "Candidates only. Also succeeds if the job is not in the list.",
      security: SIGNED_IN,
      requestBody: body("ApplicationDeleteRequest", { url: "https://staff.am/en/jobs/example" }),
      responses: {
        200: success("Removed"),
        400: error("Missing link", "Invalid job."),
        401: SIGN_IN,
        403: FORBIDDEN,
        500: SERVER_ERROR,
      },
    },
  },
  "/api/health": {
    get: {
      tags: ["System"],
      operationId: "health",
      summary: "Check the application and its database",
      security: PUBLIC,
      responses: {
        200: { description: "Healthy", content: json(ref("Health")) },
        503: {
          description: "The database cannot be reached",
          content: json(ref("Health"), { status: "unhealthy", database: { connected: false } }),
        },
      },
    },
  },
};

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "MyOnlineResume.am API",
    version: "1.0.0",
    description:
      "Internal API of the website, documented for development only. A request body that is not a JSON object is answered with 400. Sign in with POST /api/auth/login first: the browser keeps the session cookie and sends it with every request. Requests change real data in the database of this server.",
  },
  servers: [{ url: "/", description: "This server" }],
  tags: [
    { name: "Authentication" },
    { name: "Account" },
    { name: "Resumes" },
    { name: "Job applications" },
    { name: "System" },
  ],
  paths,
  components: {
    schemas,
    securitySchemes: {
      session: {
        type: "apiKey",
        in: "cookie",
        name: "session",
        description: "Set by POST /api/auth/login. It cannot be typed here, because the cookie is HttpOnly.",
      },
    },
  },
};
