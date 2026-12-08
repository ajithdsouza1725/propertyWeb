-- Messaging: WhatsApp OTP login, web push subscriptions, server secrets and automated lead
-- follow-ups. Additive only: new tables, nullable columns, and one widened check constraint
-- (values only added, never removed), so older API builds on the same database keep working.

-- 1. One-time login codes sent over WhatsApp. Only an HMAC of the code is stored.
CREATE TABLE IF NOT EXISTS otp_codes (
  id          BIGSERIAL PRIMARY KEY,
  phone       VARCHAR(20)  NOT NULL,
  code_hash   VARCHAR(128) NOT NULL,
  purpose     VARCHAR(20)  NOT NULL DEFAULT 'LOGIN',
  expires_at  TIMESTAMPTZ  NOT NULL,
  attempts    INT          NOT NULL DEFAULT 0,
  consumed_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  request_ip  VARCHAR(64)
);
CREATE INDEX IF NOT EXISTS idx_otp_codes_phone_created ON otp_codes (phone, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_codes_ip_created ON otp_codes (request_ip, created_at DESC);

-- 2. Server-generated secrets that must survive restarts (e.g. the VAPID key pair when it is
--    not supplied through the environment).
CREATE TABLE IF NOT EXISTS app_secrets (
  name       VARCHAR(80) PRIMARY KEY,
  value      TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Browser push subscriptions (one per device/browser).
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint        TEXT        NOT NULL UNIQUE,
  p256dh          VARCHAR(200) NOT NULL,
  auth            VARCHAR(100) NOT NULL,
  user_agent      VARCHAR(400),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_success_at TIMESTAMPTZ,
  failure_count   INT         NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON push_subscriptions (user_id);

-- 4. Automated follow-ups: remember what was already sent so nothing goes out twice.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS auto_visit_followup_at TIMESTAMPTZ;
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS auto_nudge_at TIMESTAMPTZ;

-- 5. Lead history gets an AUTO kind for actions the system takes by itself.
ALTER TABLE enquiry_activities DROP CONSTRAINT IF EXISTS enquiry_activities_kind_check;
ALTER TABLE enquiry_activities ADD CONSTRAINT enquiry_activities_kind_check
  CHECK (kind IN ('NOTE','CALL','WHATSAPP','EMAIL','STAGE','ASSIGN','VISIT','AUTO'));
