BEGIN;

CREATE TABLE public.dd_admin_invites (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dd_admin_invites_email_normalized CHECK (email = lower(btrim(email)) AND length(email) <= 254)
);
ALTER TABLE public.dd_admin_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dd_admin_invites FROM PUBLIC, anon, authenticated;
INSERT INTO public.dd_admin_invites (email)
VALUES ('vu2s2526004@pvppcoe.ac.in')
ON CONFLICT (email) DO NOTHING;

CREATE TABLE public.dd_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dd_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dd_admins FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.dd_admins TO authenticated;
CREATE POLICY dd_admins_read_self ON public.dd_admins
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.is_dd_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.dd_admins
    WHERE user_id = (SELECT auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION public.is_dd_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_dd_admin() TO authenticated;

CREATE TABLE public.dd_questions (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  mission smallint NOT NULL CHECK (mission BETWEEN 1 AND 4),
  category text NOT NULL CHECK (length(btrim(category)) BETWEEN 1 AND 100),
  question text NOT NULL CHECK (length(btrim(question)) BETWEEN 1 AND 2000),
  options jsonb NOT NULL CHECK (
    CASE WHEN jsonb_typeof(options) = 'array'
      THEN jsonb_array_length(options) = 4
      ELSE false
    END
  ),
  correct_option smallint NOT NULL CHECK (correct_option BETWEEN 0 AND 3),
  explanation text NOT NULL DEFAULT '' CHECK (length(explanation) <= 2000),
  time_limit integer NOT NULL DEFAULT 30 CHECK (time_limit BETWEEN 5 AND 600),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dd_questions_mission_question_unique UNIQUE (mission, question)
);
ALTER TABLE public.dd_questions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dd_questions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dd_questions TO authenticated;
CREATE POLICY dd_questions_admin_all ON public.dd_questions
  FOR ALL TO authenticated
  USING (public.is_dd_admin())
  WITH CHECK (public.is_dd_admin());

CREATE TABLE public.dd_access_codes (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  code text NOT NULL UNIQUE,
  single_use boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  assigned_to text CHECK (assigned_to IS NULL OR length(assigned_to) <= 254),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dd_access_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dd_access_codes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.dd_access_codes TO authenticated;
GRANT UPDATE (revoked_at) ON public.dd_access_codes TO authenticated;
CREATE POLICY dd_access_codes_admin_select ON public.dd_access_codes
  FOR SELECT TO authenticated USING (public.is_dd_admin());
CREATE POLICY dd_access_codes_admin_revoke ON public.dd_access_codes
  FOR UPDATE TO authenticated
  USING (public.is_dd_admin())
  WITH CHECK (public.is_dd_admin());

CREATE TABLE public.dd_event_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  starts_at timestamptz,
  ends_at timestamptz,
  violation_threshold integer NOT NULL DEFAULT 5 CHECK (violation_threshold BETWEEN 1 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_at IS NULL OR ends_at IS NULL OR starts_at < ends_at)
);
ALTER TABLE public.dd_event_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dd_event_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.dd_event_settings TO authenticated;
CREATE POLICY dd_event_settings_admin_all ON public.dd_event_settings
  FOR ALL TO authenticated
  USING (public.is_dd_admin())
  WITH CHECK (public.is_dd_admin());

CREATE TABLE public.dd_admin_audit (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  resource text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dd_admin_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dd_admin_audit FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.dd_admin_audit TO authenticated;
CREATE POLICY dd_admin_audit_admin_read ON public.dd_admin_audit
  FOR SELECT TO authenticated USING (public.is_dd_admin());

CREATE TABLE public.dd_quiz_attempts (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  token_hash text NOT NULL UNIQUE CHECK (length(token_hash) = 64),
  access_code_id uuid REFERENCES public.dd_access_codes(id) ON DELETE SET NULL,
  display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 50),
  question_set jsonb NOT NULL CHECK (jsonb_typeof(question_set) = 'array'),
  current_index integer NOT NULL DEFAULT 0 CHECK (current_index >= 0),
  score integer NOT NULL DEFAULT 0 CHECK (score >= 0),
  started_at timestamptz NOT NULL DEFAULT now(),
  deadline_at timestamptz NOT NULL,
  completed_at timestamptz,
  CONSTRAINT dd_quiz_attempts_score_within_total CHECK (score <= jsonb_array_length(question_set))
);
ALTER TABLE public.dd_quiz_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dd_quiz_attempts FROM PUBLIC, anon, authenticated;

INSERT INTO public.dd_event_settings (id, violation_threshold)
VALUES (true, 5)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.dd_questions (mission, category, question, options, correct_option, explanation, time_limit)
VALUES
  (1, 'Networking', 'Which protocol translates a domain name into an IP address?', '["HTTP", "DNS", "FTP", "SSH"]'::jsonb, 1, 'The Domain Name System resolves human-readable domain names to IP addresses.', 30),
  (2, 'Artificial intelligence', 'What is overfitting in a machine learning model?', '["Performing well on new data", "Learning training data too closely", "Using too little memory", "Encrypting the dataset"]'::jsonb, 1, 'An overfit model memorizes patterns in its training set and performs poorly on unseen data.', 30),
  (3, 'Algorithms', 'Which data structure follows a first-in, first-out order?', '["Stack", "Tree", "Queue", "Graph"]'::jsonb, 2, 'A queue processes items in the order they arrive: first in, first out.', 30),
  (4, 'Cybersecurity', 'Which practice adds another layer of protection to an account?', '["Reusing passwords", "Multi-factor authentication", "Disabling updates", "Sharing credentials"]'::jsonb, 1, 'Multi-factor authentication requires another proof of identity in addition to a password.', 30)
ON CONFLICT (mission, question) DO NOTHING;

CREATE OR REPLACE FUNCTION public.dd_enroll_invited_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND NEW.email IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.dd_admin_invites invite
    WHERE invite.email = lower(btrim(NEW.email))
  ) THEN
    INSERT INTO public.dd_admins (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.dd_enroll_invited_admin() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS dd_auth_confirmed_admin ON auth.users;
CREATE TRIGGER dd_auth_confirmed_admin
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.dd_enroll_invited_admin();

CREATE OR REPLACE FUNCTION public.dd_log_admin_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.dd_admin_audit (actor_id, action, resource)
  VALUES ((SELECT auth.uid()), lower(TG_OP), TG_TABLE_NAME);
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.dd_log_admin_change() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER dd_audit_questions
  AFTER INSERT OR UPDATE OR DELETE ON public.dd_questions
  FOR EACH ROW EXECUTE FUNCTION public.dd_log_admin_change();
CREATE TRIGGER dd_audit_access_codes
  AFTER INSERT OR UPDATE OR DELETE ON public.dd_access_codes
  FOR EACH ROW EXECUTE FUNCTION public.dd_log_admin_change();
CREATE TRIGGER dd_audit_event_settings
  AFTER INSERT OR UPDATE OR DELETE ON public.dd_event_settings
  FOR EACH ROW EXECUTE FUNCTION public.dd_log_admin_change();

CREATE OR REPLACE FUNCTION public.dd_start_named_quiz(p_code text, p_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code public.dd_access_codes%ROWTYPE;
  v_question_set jsonb;
  v_token text;
  v_deadline timestamptz;
BEGIN
  IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 50 OR p_name ~ '[[:cntrl:]]' THEN
    RETURN jsonb_build_object('error', 'invalid_name');
  END IF;
  IF p_code IS NULL OR length(btrim(p_code)) NOT BETWEEN 1 AND 32 THEN
    RETURN jsonb_build_object('error', 'invalid_code');
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.dd_event_settings
    WHERE id = true AND starts_at IS NOT NULL AND starts_at > clock_timestamp()
  ) THEN
    RETURN jsonb_build_object('error', 'event_not_started');
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.dd_event_settings
    WHERE id = true AND ends_at IS NOT NULL AND ends_at <= clock_timestamp()
  ) THEN
    RETURN jsonb_build_object('error', 'event_closed');
  END IF;

  SELECT * INTO v_code
  FROM public.dd_access_codes
  WHERE code = upper(btrim(p_code))
  FOR UPDATE;

  IF NOT FOUND OR v_code.revoked_at IS NOT NULL
     OR (v_code.expires_at IS NOT NULL AND v_code.expires_at <= clock_timestamp())
     OR (v_code.single_use AND v_code.used_count > 0) THEN
    RETURN jsonb_build_object('error', 'invalid_code');
  END IF;

  SELECT jsonb_agg(
    jsonb_build_object(
      'mission', chosen.mission,
      'category', chosen.category,
      'question', chosen.question,
      'options', chosen.options,
      'correct_option', chosen.correct_option,
      'explanation', chosen.explanation,
      'time_limit', chosen.time_limit
    ) ORDER BY chosen.mission, chosen.position
  ) INTO v_question_set
  FROM (
    SELECT q.mission, q.category, q.question, q.options, q.correct_option, q.explanation, q.time_limit,
      row_number() OVER (PARTITION BY q.mission ORDER BY random()) AS position
    FROM public.dd_questions q
  ) chosen
  WHERE chosen.position <= 5;

  IF v_question_set IS NULL OR jsonb_array_length(v_question_set) = 0 THEN
    RETURN jsonb_build_object('error', 'no_questions');
  END IF;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  v_deadline := clock_timestamp() + (((v_question_set -> 0 ->> 'time_limit')::integer) * interval '1 second');

  UPDATE public.dd_access_codes
  SET used_count = used_count + 1
  WHERE id = v_code.id;

  INSERT INTO public.dd_quiz_attempts (
    token_hash, access_code_id, display_name, question_set, current_index, score, deadline_at
  ) VALUES (
    encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex'),
    v_code.id,
    btrim(p_name),
    v_question_set,
    0,
    0,
    v_deadline
  );

  RETURN jsonb_build_object(
    'token', v_token,
    'index', 0,
    'total', jsonb_array_length(v_question_set),
    'deadline', v_deadline,
    'completed', false,
    'question', (v_question_set -> 0) - 'correct_option' - 'explanation' - 'time_limit'
  );
END;
$$;
REVOKE ALL ON FUNCTION public.dd_start_named_quiz(text, text) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.dd_start_named_quiz(text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.dd_answer_quiz(p_token text, p_index integer, p_choice integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_attempt public.dd_quiz_attempts%ROWTYPE;
  v_question jsonb;
  v_next_question jsonb;
  v_total integer;
  v_next_index integer;
  v_next_score integer;
  v_next_deadline timestamptz;
BEGIN
  IF p_token IS NULL OR length(p_token) > 128 OR p_index IS NULL THEN
    RETURN jsonb_build_object('error', 'invalid_session');
  END IF;

  SELECT * INTO v_attempt
  FROM public.dd_quiz_attempts
  WHERE token_hash = encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'invalid_session');
  END IF;

  v_total := jsonb_array_length(v_attempt.question_set);
  IF v_attempt.completed_at IS NOT NULL THEN
    RETURN jsonb_build_object('index', v_attempt.current_index, 'total', v_total, 'completed', true, 'score', v_attempt.score);
  END IF;

  v_question := v_attempt.question_set -> v_attempt.current_index;
  IF p_index = -1 THEN
    RETURN jsonb_build_object(
      'index', v_attempt.current_index,
      'total', v_total,
      'deadline', v_attempt.deadline_at,
      'completed', false,
      'score', v_attempt.score,
      'question', v_question - 'correct_option' - 'explanation' - 'time_limit'
    );
  END IF;

  IF p_index <> v_attempt.current_index THEN
    RETURN jsonb_build_object(
      'index', v_attempt.current_index,
      'total', v_total,
      'deadline', v_attempt.deadline_at,
      'completed', false,
      'score', v_attempt.score,
      'question', v_question - 'correct_option' - 'explanation' - 'time_limit'
    );
  END IF;

  IF p_choice IS NOT NULL AND p_choice NOT BETWEEN 0 AND 3 THEN
    RETURN jsonb_build_object('error', 'invalid_choice');
  END IF;

  v_next_score := v_attempt.score;
  IF clock_timestamp() < v_attempt.deadline_at
     AND p_choice IS NOT NULL
     AND p_choice = (v_question ->> 'correct_option')::integer THEN
    v_next_score := v_next_score + 1;
  END IF;

  v_next_index := v_attempt.current_index + 1;
  IF v_next_index >= v_total THEN
    UPDATE public.dd_quiz_attempts
    SET current_index = v_attempt.current_index,
        score = v_next_score,
        completed_at = clock_timestamp()
    WHERE id = v_attempt.id;
    RETURN jsonb_build_object('index', v_attempt.current_index, 'total', v_total, 'completed', true, 'score', v_next_score);
  END IF;

  v_next_question := v_attempt.question_set -> v_next_index;
  v_next_deadline := clock_timestamp() + (((v_next_question ->> 'time_limit')::integer) * interval '1 second');
  UPDATE public.dd_quiz_attempts
  SET current_index = v_next_index,
      score = v_next_score,
      deadline_at = v_next_deadline
  WHERE id = v_attempt.id;

  RETURN jsonb_build_object(
    'index', v_next_index,
    'total', v_total,
    'deadline', v_next_deadline,
    'completed', false,
    'score', v_next_score,
    'question', v_next_question - 'correct_option' - 'explanation' - 'time_limit'
  );
END;
$$;
REVOKE ALL ON FUNCTION public.dd_answer_quiz(text, integer, integer) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.dd_answer_quiz(text, integer, integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.dd_quiz_leaderboard(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_result jsonb;
  v_hash text;
BEGIN
  IF p_token IS NULL OR length(p_token) > 128 THEN
    RETURN '[]'::jsonb;
  END IF;
  v_hash := encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');
  IF NOT EXISTS (
    SELECT 1 FROM public.dd_quiz_attempts
    WHERE token_hash = v_hash AND completed_at IS NOT NULL
  ) THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT coalesce(
    jsonb_agg(jsonb_build_object('name', ranked.display_name, 'score', ranked.score, 'total', ranked.total)
      ORDER BY ranked.score DESC, ranked.completed_at ASC),
    '[]'::jsonb
  ) INTO v_result
  FROM (
    SELECT display_name, score, jsonb_array_length(question_set) AS total, completed_at
    FROM public.dd_quiz_attempts
    WHERE completed_at IS NOT NULL
    ORDER BY score DESC, completed_at ASC
    LIMIT 3
  ) ranked;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.dd_quiz_leaderboard(text) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.dd_quiz_leaderboard(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.dd_generate_codes(
  p_count integer,
  p_single_use boolean,
  p_expires_at timestamptz,
  p_assigned_to text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code text;
  v_index integer;
BEGIN
  IF NOT public.is_dd_admin() THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  IF p_count IS NULL OR p_count NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'invalid code count' USING ERRCODE = '22023';
  END IF;
  IF p_expires_at IS NOT NULL AND p_expires_at <= clock_timestamp() THEN
    RAISE EXCEPTION 'expiration must be in the future' USING ERRCODE = '22023';
  END IF;
  IF p_assigned_to IS NOT NULL AND length(p_assigned_to) > 254 THEN
    RAISE EXCEPTION 'participant label is too long' USING ERRCODE = '22023';
  END IF;

  FOR v_index IN 1..p_count LOOP
    v_code := 'D-' || upper(substr(replace(pg_catalog.gen_random_uuid()::text, '-', ''), 1, 16));
    INSERT INTO public.dd_access_codes (code, single_use, expires_at, assigned_to)
    VALUES (v_code, coalesce(p_single_use, true), p_expires_at, nullif(btrim(p_assigned_to), ''));
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.dd_generate_codes(integer, boolean, timestamptz, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dd_generate_codes(integer, boolean, timestamptz, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.dd_admin_participation_counts()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_dd_admin() THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'started', (SELECT count(*) FROM public.dd_quiz_attempts),
    'completed', (SELECT count(*) FROM public.dd_quiz_attempts WHERE completed_at IS NOT NULL)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.dd_admin_participation_counts() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dd_admin_participation_counts() TO authenticated;

COMMIT;
