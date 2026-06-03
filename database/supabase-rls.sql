-- Ejecutar en Supabase SQL Editor DESPUÉS de schema.postgresql.sql y supabase-auth-sync.sql
-- Políticas RLS para la app móvil (usuarios autenticados)

-- Helper: id de perfil del usuario autenticado
CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.users WHERE auth_id = auth.uid() LIMIT 1;
$$;

-- USERS
DROP POLICY IF EXISTS users_select ON users;
CREATE POLICY users_select ON users FOR SELECT TO authenticated USING (active = TRUE);
DROP POLICY IF EXISTS users_update_own ON users;
CREATE POLICY users_update_own ON users FOR UPDATE TO authenticated
  USING (auth_id = auth.uid());

-- POSTS
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY posts_select ON posts FOR SELECT TO authenticated USING (true);
CREATE POLICY posts_insert ON posts FOR INSERT TO authenticated
  WITH CHECK (author_id = public.current_profile_id());
CREATE POLICY posts_update_own ON posts FOR UPDATE TO authenticated
  USING (author_id = public.current_profile_id());
CREATE POLICY posts_delete_own ON posts FOR DELETE TO authenticated
  USING (author_id = public.current_profile_id());

-- POST REACTIONS, COMMENTS, REPORTS, HIDDEN
ALTER TABLE post_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY post_reactions_all ON post_reactions FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY post_comments_all ON post_comments FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE post_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY post_reports_all ON post_reports FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE user_hidden_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_hidden_own ON user_hidden_posts FOR ALL TO authenticated
  USING (user_id = public.current_profile_id()) WITH CHECK (user_id = public.current_profile_id());

ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
CREATE POLICY polls_all ON polls FOR ALL TO authenticated USING (true) WITH CHECK (true);
ALTER TABLE poll_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY poll_options_all ON poll_options FOR ALL TO authenticated USING (true) WITH CHECK (true);
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY poll_votes_all ON poll_votes FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- CHAT
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY conversations_own ON conversations FOR ALL TO authenticated
  USING (owner_user_id = public.current_profile_id())
  WITH CHECK (owner_user_id = public.current_profile_id());

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY messages_select ON messages FOR SELECT TO authenticated USING (true);
CREATE POLICY messages_insert ON messages FOR INSERT TO authenticated WITH CHECK (true);

-- FRIENDSHIPS & BLOCKS
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY friendships_all ON friendships FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_blocks_all ON user_blocks FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- NOTIFICATIONS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notifications_select ON notifications FOR SELECT TO authenticated
  USING (recipient_user_id IS NULL OR recipient_user_id = public.current_profile_id());
CREATE POLICY notifications_insert ON notifications FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY notifications_update ON notifications FOR UPDATE TO authenticated USING (true);

-- INCIDENTS
ALTER TABLE incident_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY incidents_select ON incident_reports FOR SELECT TO authenticated USING (true);
CREATE POLICY incidents_insert ON incident_reports FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY incidents_update ON incident_reports FOR UPDATE TO authenticated USING (true);

ALTER TABLE incident_report_recipients ENABLE ROW LEVEL SECURITY;
CREATE POLICY incident_recipients_all ON incident_report_recipients FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- EVENTS & TOURISM
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
CREATE POLICY events_all ON events FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE tourism_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY tourism_all ON tourism_listings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- WALLET
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallets_own ON wallets FOR ALL TO authenticated
  USING (user_id = public.current_profile_id()) WITH CHECK (user_id = public.current_profile_id());

ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallet_tx_own ON wallet_transactions FOR ALL TO authenticated
  USING (user_id = public.current_profile_id()) WITH CHECK (user_id = public.current_profile_id());

-- MERCHANT
ALTER TABLE merchant_stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY merchant_stores_own ON merchant_stores FOR ALL TO authenticated
  USING (user_id = public.current_profile_id()) WITH CHECK (user_id = public.current_profile_id());

ALTER TABLE merchant_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY merchant_products_all ON merchant_products FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- MAP (lectura pública autenticada)
ALTER TABLE map_places ENABLE ROW LEVEL SECURITY;
CREATE POLICY map_places_read ON map_places FOR SELECT TO authenticated USING (true);
