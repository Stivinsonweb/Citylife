-- =============================================================================
-- CityLife — Crear TODAS las tablas y campos (PostgreSQL 15+ / Supabase)
-- Ejecutar en: Supabase → SQL Editor → New query → Run
-- Derivado de: src/types/, src/services/, src/data/
-- Zona horaria: America/Bogota
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- CREATE EXTENSION IF NOT EXISTS postgis; -- opcional para consultas geo avanzadas

-- -----------------------------------------------------------------------------
-- ENUMS
-- -----------------------------------------------------------------------------

CREATE TYPE user_type AS ENUM (
  'ciudadano', 'comerciante', 'superadmin', 'admin', 'policia', 'bombero', 'invitado'
);

CREATE TYPE chat_type AS ENUM ('ciudadano-ciudadano', 'ciudadano-comerciante');

CREATE TYPE message_request_status AS ENUM ('none', 'pending', 'accepted', 'declined');

CREATE TYPE friendship_status AS ENUM ('pending', 'accepted');

CREATE TYPE post_type AS ENUM ('text', 'image', 'poll');

CREATE TYPE map_marker_category AS ENUM ('security', 'mobility', 'tourism', 'commerce', 'event');

CREATE TYPE map_marker_source AS ENUM ('osm', 'fallback', 'nominatim', 'user');

CREATE TYPE notification_type AS ENUM ('info', 'alert', 'event', 'payment', 'security');

CREATE TYPE incident_recipient_role AS ENUM ('policia', 'bombero', 'admin', 'superadmin');

CREATE TYPE incident_report_status AS ENUM ('enviado', 'recibido', 'en_camino', 'resuelto');

CREATE TYPE transaction_type AS ENUM ('credit', 'debit');

CREATE TYPE urban_alert_type AS ENUM ('info', 'warning', 'emergency');

CREATE TYPE mobility_route_status AS ENUM ('normal', 'delayed', 'closed');

CREATE TYPE government_service_status AS ENUM ('available', 'pending', 'closed');

CREATE TYPE security_contact_type AS ENUM ('police', 'fire', 'health', 'community');

CREATE TYPE activity_type AS ENUM ('payment', 'booking', 'alert', 'event');

-- -----------------------------------------------------------------------------
-- 1. IDENTIDAD Y AUTENTICACIÓN
-- -----------------------------------------------------------------------------

CREATE TABLE users (
  id              TEXT PRIMARY KEY,
  auth_id         UUID UNIQUE,
  name            TEXT NOT NULL,
  email           TEXT NOT NULL,
  username        TEXT,
  phone           TEXT NOT NULL DEFAULT '',
  avatar_url      TEXT,
  city            TEXT NOT NULL DEFAULT 'Quibdó',
  member_since    TEXT,
  user_type       user_type NOT NULL DEFAULT 'ciudadano',
  badge           TEXT,
  department      TEXT,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  password_hash   TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_unique UNIQUE (email),
  CONSTRAINT users_username_unique UNIQUE (username)
);

CREATE INDEX idx_users_type_active ON users (user_type, active);
CREATE INDEX idx_users_city ON users (city);

CREATE TABLE sessions (
  id              TEXT PRIMARY KEY DEFAULT encode(gen_random_bytes(32), 'hex'),
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash      TEXT NOT NULL,
  is_guest        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ NOT NULL,
  revoked_at      TIMESTAMPTZ
);

CREATE INDEX idx_sessions_user ON sessions (user_id);
CREATE INDEX idx_sessions_expires ON sessions (expires_at) WHERE revoked_at IS NULL;

CREATE TABLE password_recovery_codes (
  email           TEXT NOT NULL,
  code            TEXT NOT NULL,
  expires_at      TIMESTAMPTZ NOT NULL,
  used_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (email, code)
);

CREATE INDEX idx_recovery_email ON password_recovery_codes (email);

-- -----------------------------------------------------------------------------
-- 2. PERFIL, PRESENCIA Y AJUSTES
-- -----------------------------------------------------------------------------

CREATE TABLE user_presence (
  user_id         TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  is_online       BOOLEAN NOT NULL DEFAULT FALSE,
  last_seen_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_settings (
  user_id               TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  share_location        BOOLEAN NOT NULL DEFAULT TRUE,
  biometric_enabled     BOOLEAN NOT NULL DEFAULT FALSE,
  urban_alerts_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
  profile_visible       BOOLEAN NOT NULL DEFAULT TRUE,
  push_enabled          BOOLEAN NOT NULL DEFAULT TRUE,
  offline_mode          BOOLEAN NOT NULL DEFAULT TRUE,
  default_payment_id    TEXT,
  theme                 TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  onboarding_complete   BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. GRAFO SOCIAL
-- -----------------------------------------------------------------------------

CREATE TABLE friendships (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          friendship_status NOT NULL DEFAULT 'pending',
  requested_by    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT friendships_no_self CHECK (user_id <> friend_id),
  CONSTRAINT friendships_pair_unique UNIQUE (user_id, friend_id)
);

CREATE INDEX idx_friendships_user_status ON friendships (user_id, status);
CREATE INDEX idx_friendships_friend_status ON friendships (friend_id, status);

CREATE TABLE user_blocks (
  blocker_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT user_blocks_no_self CHECK (blocker_id <> blocked_id)
);

CREATE INDEX idx_user_blocks_blocked ON user_blocks (blocked_id);

CREATE TABLE user_reports (
  id              TEXT PRIMARY KEY,
  reporter_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reported_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason          TEXT,
  source          TEXT DEFAULT 'profile', -- profile | chat | post
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_reports_no_self CHECK (reporter_id <> reported_id)
);

CREATE INDEX idx_user_reports_reported ON user_reports (reported_id);

-- -----------------------------------------------------------------------------
-- 4. CHAT Y MENSAJERÍA
-- -----------------------------------------------------------------------------

CREATE TABLE conversations (
  id                          TEXT PRIMARY KEY,
  type                        chat_type NOT NULL,
  owner_user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  peer_user_id                TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_message_preview        TEXT NOT NULL DEFAULT '',
  last_message_at             TIMESTAMPTZ,
  unread_count                INT NOT NULL DEFAULT 0,
  message_request_status      message_request_status NOT NULL DEFAULT 'none',
  message_request_initiator_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT conversations_owner_peer_type_unique UNIQUE (owner_user_id, peer_user_id, type)
);

CREATE INDEX idx_conversations_owner_last ON conversations (owner_user_id, last_message_at DESC);

CREATE TABLE messages (
  id                  TEXT PRIMARY KEY,
  conversation_id     TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text                TEXT NOT NULL,
  sent_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_message_request  BOOLEAN NOT NULL DEFAULT FALSE,
  shared_post_id      TEXT
);

CREATE INDEX idx_messages_conversation_sent ON messages (conversation_id, sent_at);

-- -----------------------------------------------------------------------------
-- 5. FEED / PUBLICACIONES
-- -----------------------------------------------------------------------------

CREATE TABLE posts (
  id                  TEXT PRIMARY KEY,
  author_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type                post_type NOT NULL DEFAULT 'text',
  content             TEXT NOT NULL DEFAULT '',
  image_url           TEXT,
  repost_of_post_id   TEXT REFERENCES posts(id) ON DELETE SET NULL,
  repost_snapshot     JSONB, -- RepostReference completo para display
  reports_count       INT NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_posts_author_created ON posts (author_id, created_at DESC);
CREATE INDEX idx_posts_created ON posts (created_at DESC);
CREATE INDEX idx_posts_repost_source ON posts (repost_of_post_id);

-- Una republicación por usuario por publicación original
CREATE UNIQUE INDEX idx_posts_unique_repost
  ON posts (author_id, repost_of_post_id)
  WHERE repost_of_post_id IS NOT NULL;

ALTER TABLE messages
  ADD CONSTRAINT messages_shared_post_id_fkey
  FOREIGN KEY (shared_post_id) REFERENCES posts(id) ON DELETE SET NULL;

CREATE TABLE post_comments (
  id              TEXT PRIMARY KEY,
  post_id         TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id       TEXT REFERENCES post_comments(id) ON DELETE CASCADE,
  text            TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_post_comments_post ON post_comments (post_id, created_at);
CREATE INDEX idx_post_comments_parent ON post_comments (parent_id);

CREATE TABLE polls (
  post_id         TEXT PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
  question        TEXT NOT NULL
);

CREATE TABLE poll_options (
  id              TEXT PRIMARY KEY,
  post_id         TEXT NOT NULL REFERENCES polls(post_id) ON DELETE CASCADE,
  text            TEXT NOT NULL,
  sort_order      INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_poll_options_post ON poll_options (post_id, sort_order);

CREATE TABLE poll_votes (
  post_id         TEXT NOT NULL REFERENCES polls(post_id) ON DELETE CASCADE,
  option_id       TEXT NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  voted_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE post_reactions (
  post_id         TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  emoji           TEXT NOT NULL DEFAULT '👍',
  reacted_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE post_reports (
  post_id         TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  reporter_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, reporter_id)
);

CREATE TABLE user_hidden_posts (
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id         TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  hidden_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

-- -----------------------------------------------------------------------------
-- 6. SEGURIDAD CIUDADANA
-- -----------------------------------------------------------------------------

CREATE TABLE incident_reports (
  id              TEXT PRIMARY KEY,
  author_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name     TEXT NOT NULL DEFAULT '',
  author_city     TEXT NOT NULL DEFAULT 'Quibdó',
  recipient_role  incident_recipient_role NOT NULL,
  recipient_label TEXT NOT NULL,
  description     TEXT NOT NULL,
  status          incident_report_status NOT NULL DEFAULT 'enviado',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_incident_reports_author ON incident_reports (author_id, created_at DESC);
CREATE INDEX idx_incident_reports_status ON incident_reports (status);

CREATE TABLE incident_report_recipients (
  report_id       TEXT NOT NULL REFERENCES incident_reports(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notified_at     TIMESTAMPTZ,
  PRIMARY KEY (report_id, user_id)
);

CREATE INDEX idx_incident_recipients_user ON incident_report_recipients (user_id);

CREATE TABLE urban_alerts (
  id              TEXT PRIMARY KEY,
  type            urban_alert_type NOT NULL,
  title           TEXT NOT NULL,
  message         TEXT NOT NULL,
  location        TEXT,
  city            TEXT DEFAULT 'Quibdó',
  published_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ,
  active          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE security_contacts (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  phone           TEXT NOT NULL,
  type            security_contact_type NOT NULL,
  city            TEXT DEFAULT 'Quibdó',
  sort_order      INT NOT NULL DEFAULT 0
);

-- -----------------------------------------------------------------------------
-- 7. EVENTOS Y TURISMO
-- -----------------------------------------------------------------------------

CREATE TABLE events (
  id              TEXT PRIMARY KEY,
  author_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  event_date      TEXT NOT NULL,
  event_time      TEXT NOT NULL,
  location        TEXT NOT NULL,
  latitude        DOUBLE PRECISION NOT NULL,
  longitude       DOUBLE PRECISION NOT NULL,
  image_url       TEXT,
  category        TEXT NOT NULL DEFAULT 'Cultural',
  attendees_count INT NOT NULL DEFAULT 0,
  feed_post_id    TEXT REFERENCES posts(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_author ON events (author_id);
CREATE INDEX idx_events_coords ON events (latitude, longitude);

CREATE TABLE tourism_listings (
  id              TEXT PRIMARY KEY,
  author_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  category        TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  location        TEXT NOT NULL,
  latitude        DOUBLE PRECISION NOT NULL,
  longitude       DOUBLE PRECISION NOT NULL,
  image_url       TEXT,
  rating          NUMERIC(2,1) NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tourism_author ON tourism_listings (author_id);
CREATE INDEX idx_tourism_coords ON tourism_listings (latitude, longitude);

-- Caché de datos regionales (OSM, Wikipedia, catálogo Chocó)
CREATE TABLE regional_events_cache (
  id              TEXT PRIMARY KEY,
  region_id       TEXT NOT NULL,
  title           TEXT NOT NULL,
  payload         JSONB NOT NULL,
  cached_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ NOT NULL
);

CREATE TABLE regional_businesses_cache (
  id              TEXT PRIMARY KEY,
  region_id       TEXT NOT NULL,
  name            TEXT NOT NULL,
  payload         JSONB NOT NULL,
  cached_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ NOT NULL
);

-- -----------------------------------------------------------------------------
-- 8. COMERCIO, MARKETPLACE Y WALLET
-- -----------------------------------------------------------------------------

CREATE TABLE merchant_stores (
  user_id         TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  store_name      TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  address         TEXT NOT NULL,
  latitude        DOUBLE PRECISION NOT NULL,
  longitude       DOUBLE PRECISION NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE merchant_products (
  id              TEXT PRIMARY KEY,
  store_user_id   TEXT NOT NULL REFERENCES merchant_stores(user_id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  price_display   TEXT NOT NULL,
  price_amount    NUMERIC(12,2) NOT NULL DEFAULT 0,
  image_url       TEXT,
  category        TEXT,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_merchant_products_store ON merchant_products (store_user_id);

-- Catálogo marketplace (seed + productos de comercios)
CREATE TABLE marketplace_products (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  seller_name     TEXT NOT NULL,
  seller_user_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
  price_display   TEXT NOT NULL,
  price_amount    NUMERIC(12,2) NOT NULL,
  image_url       TEXT,
  category        TEXT NOT NULL,
  latitude        DOUBLE PRECISION,
  longitude       DOUBLE PRECISION,
  active          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE wallets (
  user_id         TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance         NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  currency        TEXT NOT NULL DEFAULT 'COP',
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE wallet_transactions (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES wallets(user_id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  category        TEXT NOT NULL,
  amount          NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  type            transaction_type NOT NULL,
  reference_id    TEXT, -- pedido, evento, etc.
  occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wallet_tx_user_date ON wallet_transactions (user_id, occurred_at DESC);

CREATE TABLE cart_items (
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id      TEXT NOT NULL REFERENCES marketplace_products(id) ON DELETE CASCADE,
  quantity        INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE payment_methods (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label           TEXT NOT NULL,
  last_four       TEXT,
  is_default      BOOLEAN NOT NULL DEFAULT FALSE
);

-- -----------------------------------------------------------------------------
-- 9. MAPA Y MOVILIDAD
-- -----------------------------------------------------------------------------

CREATE TABLE map_places (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  address         TEXT,
  latitude        DOUBLE PRECISION NOT NULL,
  longitude       DOUBLE PRECISION NOT NULL,
  category        map_marker_category NOT NULL,
  source          map_marker_source NOT NULL DEFAULT 'osm',
  osm_type        TEXT,
  osm_id          BIGINT,
  city            TEXT DEFAULT 'Quibdó',
  cached_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_map_places_category ON map_places (category);
CREATE INDEX idx_map_places_coords ON map_places (latitude, longitude);

CREATE TABLE mobility_routes (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  origin_label    TEXT NOT NULL,
  destination_label TEXT NOT NULL,
  duration_label  TEXT NOT NULL,
  price_label     TEXT NOT NULL,
  status          mobility_route_status NOT NULL DEFAULT 'normal',
  city            TEXT DEFAULT 'Quibdó'
);

-- Rutas calculadas (OSRM) — opcional persistir historial por usuario
CREATE TABLE route_sessions (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  destination_place_id TEXT REFERENCES map_places(id) ON DELETE SET NULL,
  origin_lat      DOUBLE PRECISION NOT NULL,
  origin_lng      DOUBLE PRECISION NOT NULL,
  dest_lat        DOUBLE PRECISION NOT NULL,
  dest_lng        DOUBLE PRECISION NOT NULL,
  selected_mode   TEXT CHECK (selected_mode IN ('driving', 'walking', 'cycling')),
  routes_payload  JSONB NOT NULL, -- RouteOption[]
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_route_sessions_user ON route_sessions (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 10. NOTIFICACIONES
-- -----------------------------------------------------------------------------

CREATE TABLE notifications (
  id                  TEXT PRIMARY KEY,
  title               TEXT NOT NULL,
  message             TEXT NOT NULL,
  type                notification_type NOT NULL,
  recipient_user_id   TEXT REFERENCES users(id) ON DELETE CASCADE, -- NULL = broadcast
  sender_name         TEXT,
  report_id           TEXT REFERENCES incident_reports(id) ON DELETE SET NULL,
  read_at             TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_recipient ON notifications (recipient_user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications (recipient_user_id) WHERE read_at IS NULL;

-- -----------------------------------------------------------------------------
-- 11. GOBIERNO Y CONTENIDO CMS
-- -----------------------------------------------------------------------------

CREATE TABLE government_services (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  description     TEXT NOT NULL,
  status          government_service_status NOT NULL DEFAULT 'available',
  eta_label       TEXT,
  city            TEXT DEFAULT 'Quibdó',
  sort_order      INT NOT NULL DEFAULT 0
);

CREATE TABLE explore_categories (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  subtitle        TEXT NOT NULL,
  icon            TEXT NOT NULL,
  image_url       TEXT NOT NULL,
  route           TEXT NOT NULL,
  sort_order      INT NOT NULL DEFAULT 0
);

CREATE TABLE quick_accesses (
  id              TEXT PRIMARY KEY,
  label           TEXT NOT NULL,
  icon            TEXT NOT NULL,
  route           TEXT NOT NULL,
  color           TEXT NOT NULL,
  sort_order      INT NOT NULL DEFAULT 0
);

CREATE TABLE choco_image_cache (
  cache_key       TEXT PRIMARY KEY,
  region_id       TEXT NOT NULL,
  category        TEXT NOT NULL,
  payload         JSONB NOT NULL,
  cached_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ
);

-- -----------------------------------------------------------------------------
-- 12. REGIONES, ACTIVIDAD, ONBOARDING Y CACHÉ MAPA
-- -----------------------------------------------------------------------------

CREATE TABLE regions (
  id              TEXT PRIMARY KEY,
  label           TEXT NOT NULL,
  city            TEXT NOT NULL,
  department      TEXT NOT NULL,
  latitude        DOUBLE PRECISION NOT NULL,
  longitude       DOUBLE PRECISION NOT NULL,
  bbox_south      DOUBLE PRECISION NOT NULL,
  bbox_west       DOUBLE PRECISION NOT NULL,
  bbox_north      DOUBLE PRECISION NOT NULL,
  bbox_east       DOUBLE PRECISION NOT NULL,
  timezone        TEXT NOT NULL DEFAULT 'America/Bogota',
  active          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE user_activities (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type            activity_type NOT NULL,
  title           TEXT NOT NULL,
  subtitle        TEXT NOT NULL DEFAULT '',
  amount          NUMERIC(14,2),
  reference_id    TEXT,
  occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_activities_user ON user_activities (user_id, occurred_at DESC);

CREATE TABLE event_attendees (
  event_id        TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  registered_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (event_id, user_id)
);

CREATE INDEX idx_event_attendees_user ON event_attendees (user_id);

CREATE TABLE onboarding_slides (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  subtitle        TEXT NOT NULL DEFAULT '',
  image_url       TEXT NOT NULL,
  image_fit       TEXT NOT NULL DEFAULT 'cover' CHECK (image_fit IN ('cover', 'contain')),
  sort_order      INT NOT NULL DEFAULT 0,
  active          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE map_places_cache_meta (
  id              TEXT PRIMARY KEY DEFAULT 'quibdo',
  city            TEXT NOT NULL DEFAULT 'Quibdó',
  cached_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ NOT NULL,
  marker_count    INT NOT NULL DEFAULT 0,
  source          TEXT NOT NULL DEFAULT 'osm'
);

CREATE TABLE wallet_cards (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_type       TEXT NOT NULL CHECK (card_type IN ('balance', 'transit', 'rewards')),
  label           TEXT NOT NULL,
  value_display   TEXT NOT NULL,
  gradient_start  TEXT NOT NULL DEFAULT '#0057FF',
  gradient_end    TEXT NOT NULL DEFAULT '#00C853',
  sort_order      INT NOT NULL DEFAULT 0,
  active          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_wallet_cards_user ON wallet_cards (user_id, sort_order);

-- -----------------------------------------------------------------------------
-- 13. VISTAS ÚTILES
-- -----------------------------------------------------------------------------

CREATE VIEW v_feed_posts AS
SELECT
  p.*,
  u.name AS author_name,
  u.avatar_url AS author_avatar,
  u.city AS author_city,
  (SELECT COUNT(*) FROM post_reactions pr WHERE pr.post_id = p.id) AS reaction_count,
  (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = p.id) AS comment_count
FROM posts p
JOIN users u ON u.id = p.author_id;

CREATE VIEW v_user_friend_count AS
SELECT
  user_id,
  COUNT(*) FILTER (WHERE status = 'accepted') AS friend_count
FROM (
  SELECT user_id, status FROM friendships
  UNION ALL
  SELECT friend_id AS user_id, status FROM friendships
) f
GROUP BY user_id;

-- -----------------------------------------------------------------------------
-- 14. TRIGGERS updated_at
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION citylife_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION citylife_set_updated_at();

CREATE TRIGGER trg_posts_updated_at
  BEFORE UPDATE ON posts FOR EACH ROW EXECUTE FUNCTION citylife_set_updated_at();

CREATE TRIGGER trg_incident_reports_updated_at
  BEFORE UPDATE ON incident_reports FOR EACH ROW EXECUTE FUNCTION citylife_set_updated_at();

CREATE TRIGGER trg_friendships_updated_at
  BEFORE UPDATE ON friendships FOR EACH ROW EXECUTE FUNCTION citylife_set_updated_at();

CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON conversations FOR EACH ROW EXECUTE FUNCTION citylife_set_updated_at();

CREATE TRIGGER trg_merchant_stores_updated_at
  BEFORE UPDATE ON merchant_stores FOR EACH ROW EXECUTE FUNCTION citylife_set_updated_at();

CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION citylife_set_updated_at();

-- -----------------------------------------------------------------------------
-- FIN — 40 tablas + 2 vistas + 14 enums
-- -----------------------------------------------------------------------------
