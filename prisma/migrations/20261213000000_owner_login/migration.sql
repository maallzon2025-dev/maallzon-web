-- Owner login for the admin panel (the live database had none that the owner could use).
-- Email: maallzon.2025@gmail.com — the password was given to the owner directly and must be
-- changed after the first sign-in (Account → Change password). If the email is already
-- registered, that account becomes the owner, gets this password and is signed out everywhere.
INSERT INTO "User" ("id", "name", "email", "role", "passwordHash")
VALUES ('mz_owner', 'Store owner', 'maallzon.2025@gmail.com', 'OWNER', '$2b$12$RFY1VHURCawNJf0BeEHCQurPc4Q3czp.illtEy9ax3fCQ4LdJODx6')
ON CONFLICT ("email") DO UPDATE
SET "role" = 'OWNER',
    "passwordHash" = EXCLUDED."passwordHash",
    "sessionVersion" = "User"."sessionVersion" + 1;

-- clear any sign-in lockout for this email
DELETE FROM "RateLimit" WHERE "key" = 'signin:maallzon.2025@gmail.com';
