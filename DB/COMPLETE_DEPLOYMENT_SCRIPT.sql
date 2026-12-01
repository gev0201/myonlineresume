-- ============================================================
--  myonlineresume.am - COMPLETE DEPLOYMENT SCRIPT
--  PostgreSQL 13 or newer - Version 4.0
-- ============================================================
--  Works for BOTH cases and is safe to re-run:
--    * fresh database  : creates everything
--    * v3 database     : upgrades it, copying every "Profiles" row into
--                        "Resumes" before the old tables are dropped
--
--  Everything runs in one transaction: on any error nothing changes.
--  Back up an existing database first:
--    pg_dump -U postgres myonlineresume > backup.sql
--  Run:
--    psql -U postgres -d myonlineresume -v ON_ERROR_STOP=1 -f COMPLETE_DEPLOYMENT_SCRIPT.sql
-- ============================================================

BEGIN;

-- ============================================================
--  DICTIONARIES
-- ============================================================
CREATE TABLE IF NOT EXISTS "LanguageDicts" (
    "Id"       SMALLSERIAL PRIMARY KEY,
    "Language" VARCHAR(50) NOT NULL UNIQUE
);
INSERT INTO "LanguageDicts" ("Language") VALUES
    ('Armenian'), ('English'), ('French'), ('Russian'), ('German'), ('Spanish')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "LanguageLevelDict" (
    "Id"    SMALLSERIAL PRIMARY KEY,
    "Level" VARCHAR(50) NOT NULL UNIQUE
);
INSERT INTO "LanguageLevelDict" ("Level") VALUES
    ('Elementary'), ('Conversational'), ('Working Proficiency'), ('Fluent'), ('Native')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "SkillsLevelDict" (
    "Id"    SMALLSERIAL PRIMARY KEY,
    "Level" VARCHAR(50) NOT NULL UNIQUE
);
INSERT INTO "SkillsLevelDict" ("Level") VALUES
    ('Beginner'), ('Intermediate'), ('Advanced'), ('Expert')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "Grades" (
    "Id"   SMALLINT PRIMARY KEY,   -- also the display order
    "Name" VARCHAR(50) NOT NULL UNIQUE
);
INSERT INTO "Grades" ("Id", "Name") VALUES
    (1, 'Intern / Trainee'), (2, 'Junior'), (3, 'Middle'), (4, 'Senior'),
    (5, 'Lead'), (6, 'Manager'), (7, 'Director / Executive')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "Industries" (
    "Id"   SMALLSERIAL PRIMARY KEY,
    "Name" VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS "Occupations" (
    "Id"         SMALLSERIAL PRIMARY KEY,
    "IndustryId" SMALLINT NOT NULL REFERENCES "Industries"("Id"),
    "Name"       VARCHAR(100) NOT NULL UNIQUE
);

INSERT INTO "Industries" ("Name") VALUES
    ('Information Technology'), ('Design & Creative'), ('Finance & Accounting'),
    ('Marketing & Sales'), ('Human Resources & Administration'), ('Healthcare'),
    ('Education'), ('Engineering & Construction'), ('Hospitality & Tourism'),
    ('Law'), ('Logistics & Manufacturing'), ('Other')
ON CONFLICT DO NOTHING;

INSERT INTO "Occupations" ("IndustryId", "Name")
SELECT i."Id", v.occupation
FROM (VALUES
    ('Information Technology', 'Software Developer'),
    ('Information Technology', 'QA Engineer'),
    ('Information Technology', 'DevOps Engineer'),
    ('Information Technology', 'Data Analyst'),
    ('Information Technology', 'System Administrator'),
    ('Information Technology', 'Product Manager'),
    ('Information Technology', 'Project Manager'),
    ('Design & Creative', 'UI/UX Designer'),
    ('Design & Creative', 'Graphic Designer'),
    ('Design & Creative', 'Content Writer'),
    ('Finance & Accounting', 'Accountant'),
    ('Finance & Accounting', 'Financial Analyst'),
    ('Finance & Accounting', 'Auditor'),
    ('Marketing & Sales', 'Marketing Specialist'),
    ('Marketing & Sales', 'Sales Specialist'),
    ('Marketing & Sales', 'Customer Support Specialist'),
    ('Human Resources & Administration', 'HR Specialist'),
    ('Human Resources & Administration', 'Office Administrator'),
    ('Healthcare', 'Doctor'),
    ('Healthcare', 'Nurse'),
    ('Healthcare', 'Pharmacist'),
    ('Education', 'Teacher'),
    ('Education', 'University Lecturer'),
    ('Engineering & Construction', 'Civil Engineer'),
    ('Engineering & Construction', 'Mechanical Engineer'),
    ('Engineering & Construction', 'Electrical Engineer'),
    ('Engineering & Construction', 'Architect'),
    ('Hospitality & Tourism', 'Chef'),
    ('Hospitality & Tourism', 'Hotel / Restaurant Staff'),
    ('Hospitality & Tourism', 'Tour Guide'),
    ('Law', 'Lawyer'),
    ('Logistics & Manufacturing', 'Logistics Specialist'),
    ('Logistics & Manufacturing', 'Driver'),
    ('Logistics & Manufacturing', 'Production Worker'),
    ('Other', 'Other')
) AS v(industry, occupation)
JOIN "Industries" i ON i."Name" = v.industry
ON CONFLICT DO NOTHING;

-- ============================================================
--  USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS "Users" (
    "Id"        SERIAL        PRIMARY KEY,
    "FirstName" VARCHAR(100)  NOT NULL,
    "LastName"  VARCHAR(100)  NOT NULL,
    "Phone"     VARCHAR(20)   NOT NULL,
    "Email"     VARCHAR(254)  NOT NULL,
    "Address"   VARCHAR(300),
    "IsActive"  BOOLEAN       NOT NULL DEFAULT TRUE
);
ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "Username" VARCHAR(254);
ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "Role" VARCHAR(10) NOT NULL DEFAULT 'candidate';

-- Normalise existing rows; v3 users sign in with their email as username
UPDATE "Users" SET "Email" = lower(trim("Email")) WHERE "Email" <> lower(trim("Email"));
UPDATE "Users" SET "Phone" = regexp_replace("Phone", '[^0-9+]', '', 'g') WHERE "Phone" ~ '[^0-9+]';
UPDATE "Users" SET "Username" = "Email" WHERE "Username" IS NULL;
UPDATE "Users" SET "Username" = lower(trim("Username")) WHERE "Username" <> lower(trim("Username"));

ALTER TABLE "Users" ALTER COLUMN "Username" SET NOT NULL;
ALTER TABLE "Users" ALTER COLUMN "Role" DROP DEFAULT;

ALTER TABLE "Users" DROP CONSTRAINT IF EXISTS "Users_Email_key";
ALTER TABLE "Users" ADD  CONSTRAINT "Users_Email_key" UNIQUE ("Email");
ALTER TABLE "Users" DROP CONSTRAINT IF EXISTS "Users_Phone_key";
ALTER TABLE "Users" ADD  CONSTRAINT "Users_Phone_key" UNIQUE ("Phone");
ALTER TABLE "Users" DROP CONSTRAINT IF EXISTS "Users_Username_key";
ALTER TABLE "Users" ADD  CONSTRAINT "Users_Username_key" UNIQUE ("Username");
ALTER TABLE "Users" DROP CONSTRAINT IF EXISTS "Users_Role_check";
ALTER TABLE "Users" ADD  CONSTRAINT "Users_Role_check" CHECK ("Role" IN ('candidate', 'recruiter'));
-- Emails and usernames are not case sensitive
ALTER TABLE "Users" DROP CONSTRAINT IF EXISTS "Users_Lowercase_check";
ALTER TABLE "Users" ADD  CONSTRAINT "Users_Lowercase_check"
    CHECK ("Email" = lower("Email") AND "Username" = lower("Username"));
CREATE INDEX IF NOT EXISTS idx_users_isactive ON "Users" ("IsActive");

COMMENT ON COLUMN "Users"."Phone"    IS 'E.164, e.g. +37455123456 - UNIQUE';
COMMENT ON COLUMN "Users"."Username" IS 'Lower case alphanumeric, or the user''s own email';

-- Occupation and grade are required by the application. They stay nullable
-- here because users migrated from v3 have not chosen them yet.
CREATE TABLE IF NOT EXISTS "Candidates" (
    "UserId"        INT PRIMARY KEY REFERENCES "Users"("Id") ON DELETE CASCADE,
    "OccupationId"  SMALLINT REFERENCES "Occupations"("Id"),
    "GradeId"       SMALLINT REFERENCES "Grades"("Id"),
    "BirthDate"     DATE,
    "Gender"        VARCHAR(10) CHECK ("Gender" IN ('male', 'female', 'other')),
    "MaritalStatus" VARCHAR(10) CHECK ("MaritalStatus" IN ('single', 'married', 'divorced', 'widowed'))
);
CREATE INDEX IF NOT EXISTS idx_candidates_occupation ON "Candidates" ("OccupationId");

CREATE TABLE IF NOT EXISTS "Recruiters" (
    "UserId"  INT PRIMARY KEY REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Company" VARCHAR(200)
);

INSERT INTO "Candidates" ("UserId")
SELECT "Id" FROM "Users" WHERE "Role" = 'candidate'
ON CONFLICT DO NOTHING;

-- ============================================================
--  PASSWORDS, SESSIONS, RESET LIMIT
-- ============================================================
CREATE TABLE IF NOT EXISTS "Secret" (
    "Id"        SERIAL       PRIMARY KEY,
    "UserId"    INT          NOT NULL UNIQUE REFERENCES "Users"("Id") ON DELETE CASCADE,
    "PassHash"  VARCHAR(255) NOT NULL,
    "CreatedAt" TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE "Secret" ADD COLUMN IF NOT EXISTS "TempPassHash" VARCHAR(255);
ALTER TABLE "Secret" ADD COLUMN IF NOT EXISTS "TempExpiresAt" TIMESTAMPTZ;
COMMENT ON COLUMN "Secret"."TempPassHash" IS 'Single-use temporary password; cleared when used';
DROP INDEX IF EXISTS idx_secret_userid;  -- duplicates the UNIQUE index

CREATE OR REPLACE FUNCTION update_secret_timestamp() RETURNS TRIGGER AS $$
BEGIN
    NEW."UpdatedAt" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trigger_update_secret_timestamp ON "Secret";
CREATE TRIGGER trigger_update_secret_timestamp BEFORE UPDATE ON "Secret"
    FOR EACH ROW EXECUTE FUNCTION update_secret_timestamp();

CREATE TABLE IF NOT EXISTS "Sessions" (
    "TokenHash"          CHAR(64) PRIMARY KEY,   -- SHA-256 of the cookie token
    "UserId"             INT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "MustChangePassword" BOOLEAN NOT NULL DEFAULT FALSE,
    "ExpiresAt"          TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_userid ON "Sessions" ("UserId");

-- Keyed by email, whether or not an account exists, so the limit
-- does not reveal which addresses are registered.
CREATE TABLE IF NOT EXISTS "PasswordResetRequests" (
    "Id"          SERIAL PRIMARY KEY,
    "Email"       VARCHAR(254) NOT NULL,
    "RequestedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_resetrequests_email ON "PasswordResetRequests" ("Email", "RequestedAt");

-- ============================================================
--  RESUMES (up to 3 per candidate, enforced by the application)
-- ============================================================
CREATE TABLE IF NOT EXISTS "Resumes" (
    "Id"           SERIAL PRIMARY KEY,
    "UserId"       INT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Title"        VARCHAR(150) NOT NULL,
    "Slug"         VARCHAR(250) NOT NULL UNIQUE,
    "OccupationId" SMALLINT REFERENCES "Occupations"("Id"),
    "Visibility"   VARCHAR(10) NOT NULL DEFAULT 'private'
                   CHECK ("Visibility" IN ('private', 'link', 'public')),
    "Summary"      TEXT,
    "Experience"   JSONB NOT NULL DEFAULT '[]',
    "Education"    JSONB NOT NULL DEFAULT '[]',
    "Skills"       JSONB NOT NULL DEFAULT '[]',
    "Certificates" TEXT,
    "Hobbies"      TEXT,
    "UpdatedAt"    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_resumes_userid ON "Resumes" ("UserId");
CREATE INDEX IF NOT EXISTS idx_resumes_public ON "Resumes" ("OccupationId") WHERE "Visibility" = 'public';
COMMENT ON COLUMN "Resumes"."Visibility" IS 'private: owner only; link: anyone with the URL; public: also listed';

CREATE TABLE IF NOT EXISTS "ResumeLanguages" (
    "ResumeId"   INT NOT NULL REFERENCES "Resumes"("Id") ON DELETE CASCADE,
    "LanguageId" SMALLINT NOT NULL REFERENCES "LanguageDicts"("Id"),
    "LevelId"    SMALLINT NOT NULL REFERENCES "LanguageLevelDict"("Id"),
    PRIMARY KEY ("ResumeId", "LanguageId")
);

-- v3 upgrade: keep old URLs working ('link'), but do not list anyone publicly
-- who has not asked for it.
DO $$
DECLARE
    old_count INT;
    new_count INT;
BEGIN
    IF to_regclass('"Profiles"') IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO "Resumes" ("UserId", "Title", "Slug", "Visibility", "Summary",
                           "Experience", "Education", "Skills", "Certificates", "Hobbies")
    SELECT "UserId", 'My Resume', "UserUrl", 'link', "Summary",
           COALESCE("Experience", '[]'), COALESCE("Education", '[]'),
           COALESCE("Skills", '[]'), "Certificates", "Hobbies"
    FROM "Profiles";
    GET DIAGNOSTICS new_count = ROW_COUNT;
    SELECT count(*) INTO old_count FROM "Profiles";
    IF old_count <> new_count THEN
        RAISE EXCEPTION 'Profiles migration mismatch: % of %', new_count, old_count;
    END IF;

    INSERT INTO "ResumeLanguages" ("ResumeId", "LanguageId", "LevelId")
    SELECT r."Id", pl."LanguageId", pl."LevelId"
    FROM "ProfileLanguages" pl
    JOIN "Profiles" p ON p."UserId" = pl."UserId"
    JOIN "Resumes" r ON r."Slug" = p."UserUrl";

    DROP TABLE "ProfileLanguages";
    DROP TABLE "Profiles";
    RAISE NOTICE 'Migrated % profile(s) to resumes', new_count;
END $$;

-- Months of work across a candidate's public resumes.
-- Overlapping jobs, and the same job on several resumes, count once.
CREATE OR REPLACE FUNCTION candidate_experience_months(p_user_id INT) RETURNS INT AS $$
    WITH jobs AS (
        -- Months are numbered from year 0; e is the month after the last one worked
        SELECT
            CASE WHEN x->>'StartFrom' ~ '^(0[1-9]|1[0-2])\.(19|20)[0-9]{2}$'
                 THEN right(x->>'StartFrom', 4)::INT * 12 + left(x->>'StartFrom', 2)::INT END AS s,
            CASE WHEN COALESCE(x->>'Till', '') = ''
                 THEN EXTRACT(YEAR FROM CURRENT_DATE)::INT * 12 + EXTRACT(MONTH FROM CURRENT_DATE)::INT + 1
                 WHEN x->>'Till' ~ '^(0[1-9]|1[0-2])\.(19|20)[0-9]{2}$'
                 THEN right(x->>'Till', 4)::INT * 12 + left(x->>'Till', 2)::INT + 1 END AS e
        FROM "Resumes" r
        CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(r."Experience") = 'array' THEN r."Experience" ELSE '[]' END) x
        WHERE r."UserId" = p_user_id AND r."Visibility" = 'public'
    ),
    covered AS (
        -- Latest end of all jobs that started earlier
        SELECT s, e, MAX(e) OVER (ORDER BY s, e ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS until
        FROM jobs
        WHERE s < e
    )
    -- Count only the months of each job that earlier jobs have not covered
    SELECT COALESCE(SUM(GREATEST(e - GREATEST(s, COALESCE(until, s)), 0)), 0)::INT
    FROM covered
$$ LANGUAGE sql STABLE;

-- ============================================================
--  JOB APPLICATIONS
-- ============================================================
-- Vacancies come live from external job boards. What a candidate marks as
-- applied is stored here, because postings expire.

-- Remove the internal job table of early v4 databases, only if it is unused
DO $$
DECLARE
    has_rows BOOLEAN;
BEGIN
    IF to_regclass('"Jobs"') IS NULL THEN
        RETURN;
    END IF;
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM "JobApplications")' INTO has_rows;
    IF has_rows THEN
        RAISE EXCEPTION 'JobApplications contains data from the old job module; export or delete it first';
    END IF;
    DROP TABLE "JobApplications";
    DROP TABLE "Jobs";
END $$;

CREATE TABLE IF NOT EXISTS "JobApplications" (
    "UserId"    INT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Url"       VARCHAR(600) NOT NULL CHECK ("Url" ~* '^https://'),
    "Title"     VARCHAR(200) NOT NULL,
    "Company"   VARCHAR(200) NOT NULL,
    "Location"  VARCHAR(200) NOT NULL,
    "Source"    VARCHAR(50)  NOT NULL,
    "AppliedAt" TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY ("UserId", "Url")
);

COMMIT;
