-- Ejecutar en Supabase SQL Editor DESPUÉS de schema.postgresql.sql
-- Vincula auth.users con public.users

ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_id UUID UNIQUE;

CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users (auth_id);

-- Perfil automático al registrarse con Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (
    id,
    auth_id,
    name,
    email,
    username,
    phone,
    city,
    member_since,
    user_type,
    password_hash,
    active
  )
  VALUES (
    NEW.id::text,
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NULLIF(NEW.raw_user_meta_data->>'username', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'city', 'Quibdó'),
    to_char(NOW(), 'YYYY'),
    COALESCE((NEW.raw_user_meta_data->>'user_type')::user_type, 'ciudadano'),
    'supabase-auth',
    TRUE
  )
  ON CONFLICT (email) DO UPDATE SET
    auth_id = EXCLUDED.auth_id,
    name = COALESCE(EXCLUDED.name, users.name),
    updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- RLS básico (lectura pública de perfiles activos; edición solo el propio)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS users_select_active ON users;
CREATE POLICY users_select_active ON users
  FOR SELECT USING (active = TRUE);

DROP POLICY IF EXISTS users_update_own ON users;
CREATE POLICY users_update_own ON users
  FOR UPDATE USING (auth.uid() = auth_id);

-- Superadmin demo (crear también en Authentication → Users con mismo email/clave)
INSERT INTO users (
  id, auth_id, name, email, username, phone, city, member_since, user_type, password_hash, active
)
VALUES (
  'superadmin-1',
  NULL,
  'City Life Admin',
  'city@citylife.co',
  'City',
  '3000000000',
  'Quibdó',
  '2024',
  'superadmin',
  'supabase-auth',
  TRUE
)
ON CONFLICT (email) DO UPDATE SET
  username = EXCLUDED.username,
  user_type = EXCLUDED.user_type;
