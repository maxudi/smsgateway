-- ============================================================================
-- MIGRAÇÃO: Solicitação e Autoexclusão de Dados / Conta (LGPD & Google Play)
-- Data: 2026-11-26
-- ============================================================================

BEGIN;

-- 1. Tabela de solicitações de exclusão de dados / conta
CREATE TABLE IF NOT EXISTS public.data_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  email text NOT NULL,
  request_type text NOT NULL DEFAULT 'FULL_ACCOUNT'
    CHECK (request_type IN ('FULL_ACCOUNT', 'PARTIAL_DATA')),
  reason text,
  status text NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'COMPLETED', 'REJECTED')),
  source text NOT NULL DEFAULT 'WEB_PUBLIC'
    CHECK (source IN ('WEB_PUBLIC', 'LOGGED_IN_PROFILE')),
  processed_at timestamptz,
  processed_by uuid,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_status
  ON public.data_deletion_requests(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_email
  ON public.data_deletion_requests(lower(email));

ALTER TABLE public.data_deletion_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own deletion requests" ON public.data_deletion_requests;
CREATE POLICY "Users can view own deletion requests"
  ON public.data_deletion_requests
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

DROP POLICY IF EXISTS "Master admin can manage deletion requests" ON public.data_deletion_requests;
CREATE POLICY "Master admin can manage deletion requests"
  ON public.data_deletion_requests
  FOR ALL
  TO authenticated
  USING (public.is_master())
  WITH CHECK (public.is_master());

-- 2. RPC pública (anon + authenticated) para registrar pedido de exclusão sem expor contas existentes
CREATE OR REPLACE FUNCTION public.submit_data_deletion_request(
  p_email text,
  p_request_type text DEFAULT 'FULL_ACCOUNT',
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_email       text := lower(btrim(COALESCE(p_email, '')));
  v_type        text := upper(btrim(COALESCE(p_request_type, 'FULL_ACCOUNT')));
  v_reason      text := NULLIF(btrim(COALESCE(p_reason, '')), '');
  v_user_id     uuid := auth.uid();
  v_tenant_id   uuid := NULL;
  v_source      text := CASE WHEN auth.uid() IS NOT NULL THEN 'LOGGED_IN_PROFILE' ELSE 'WEB_PUBLIC' END;
  v_existing    RECORD;
  v_inserted    RECORD;
BEGIN
  IF v_email = '' OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Informe um endereço de e-mail válido.';
  END IF;

  IF v_type NOT IN ('FULL_ACCOUNT', 'PARTIAL_DATA') THEN
    RAISE EXCEPTION 'Tipo de solicitação inválido.';
  END IF;

  IF v_reason IS NOT NULL AND char_length(v_reason) > 1000 THEN
    v_reason := left(v_reason, 1000);
  END IF;

  SELECT id, created_at
    INTO v_existing
    FROM public.data_deletion_requests
   WHERE lower(email) = v_email
     AND request_type = v_type
     AND status = 'PENDING'
   ORDER BY created_at DESC
   LIMIT 1;

  IF v_existing.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'protocol', v_existing.id,
      'created_at', v_existing.created_at,
      'already_pending', true
    );
  END IF;

  IF v_user_id IS NOT NULL THEN
    SELECT id INTO v_tenant_id
      FROM public.tenants
     WHERE lower(email) = v_email
     LIMIT 1;
  END IF;

  INSERT INTO public.data_deletion_requests (
    user_id,
    tenant_id,
    email,
    request_type,
    reason,
    source
  )
  VALUES (
    v_user_id,
    v_tenant_id,
    v_email,
    v_type,
    v_reason,
    v_source
  )
  RETURNING id, created_at INTO v_inserted;

  RETURN jsonb_build_object(
    'protocol', v_inserted.id,
    'created_at', v_inserted.created_at,
    'already_pending', false
  );
END;
$function$;

GRANT EXECUTE ON FUNCTION public.submit_data_deletion_request(text, text, text) TO anon, authenticated;

-- 3. RPC autenticada para o próprio usuário excluir imediatamente sua conta e todos os dados
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id   uuid := auth.uid();
  v_email     text;
  v_tenant_id uuid;
  v_is_master boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;

  SELECT email INTO v_email
    FROM auth.users
   WHERE id = v_user_id;

  SELECT t.id, COALESCE(t.is_master, false)
    INTO v_tenant_id, v_is_master
    FROM public.tenants t
   WHERE lower(t.email) = lower(COALESCE(v_email, ''))
      OR t.id = (SELECT up.tenant_id FROM public.user_profiles up WHERE up.id = v_user_id LIMIT 1)
   LIMIT 1;

  IF v_is_master THEN
    RAISE EXCEPTION 'Contas Admin Master não podem ser autoexcluídas.';
  END IF;

  DELETE FROM public.webhook_delivery_queue
   WHERE webhook_id IN (SELECT id FROM public.user_webhooks WHERE user_id = v_user_id);
  DELETE FROM public.user_webhooks WHERE user_id = v_user_id;
  DELETE FROM public.sms_schedule WHERE user_id = v_user_id;
  DELETE FROM public.sms_queue
   WHERE user_id = v_user_id
      OR (v_tenant_id IS NOT NULL AND tenant_id = v_tenant_id);
  DELETE FROM public.sms_sent WHERE user_id = v_user_id;
  DELETE FROM public.sms_failed WHERE user_id = v_user_id;
  DELETE FROM public.short_links WHERE user_id = v_user_id;
  DELETE FROM public.warmup_settings WHERE user_id = v_user_id;
  DELETE FROM public.warmup_dialogues WHERE user_id = v_user_id;
  DELETE FROM public.campaigns WHERE user_id = v_user_id;
  DELETE FROM public.contact_group_members
   WHERE contact_id IN (SELECT id FROM public.contacts WHERE user_id = v_user_id);
  DELETE FROM public.contacts WHERE user_id = v_user_id;
  DELETE FROM public.sms_inbound
   WHERE device_id IN (SELECT id FROM public.devices WHERE user_id = v_user_id);
  DELETE FROM public.devices WHERE user_id = v_user_id;
  DELETE FROM public.data_deletion_requests
   WHERE user_id = v_user_id
      OR (v_email IS NOT NULL AND lower(email) = lower(v_email));

  IF v_tenant_id IS NOT NULL THEN
    DELETE FROM public.api_tokens WHERE tenant_id = v_tenant_id;
  END IF;

  DELETE FROM public.user_profiles WHERE id = v_user_id;

  IF v_tenant_id IS NOT NULL THEN
    DELETE FROM public.tenants WHERE id = v_tenant_id;
  END IF;

  DELETE FROM auth.users WHERE id = v_user_id;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

-- 4. RPCs do Admin Master para listar e resolver solicitações LGPD
CREATE OR REPLACE FUNCTION public.admin_list_data_deletion_requests()
RETURNS TABLE (
  id uuid,
  email text,
  request_type text,
  reason text,
  status text,
  source text,
  created_at timestamptz,
  processed_at timestamptz,
  admin_notes text,
  matched_tenant_id uuid,
  matched_tenant_name text,
  matched_tenant_plano text,
  matched_tenant_status text,
  matched_is_master boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_master() THEN
    RAISE EXCEPTION 'Acesso negado: apenas o Admin Master pode visualizar solicitações de exclusão.';
  END IF;

  RETURN QUERY
  SELECT
    r.id,
    r.email,
    r.request_type,
    r.reason,
    r.status,
    r.source,
    r.created_at,
    r.processed_at,
    r.admin_notes,
    t.id AS matched_tenant_id,
    t.name AS matched_tenant_name,
    t.plano AS matched_tenant_plano,
    t.status AS matched_tenant_status,
    COALESCE(t.is_master, false) AS matched_is_master
  FROM public.data_deletion_requests r
  LEFT JOIN public.tenants t ON lower(t.email) = lower(r.email)
  ORDER BY
    CASE WHEN r.status = 'PENDING' THEN 0 ELSE 1 END,
    r.created_at DESC;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.admin_list_data_deletion_requests() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_resolve_data_deletion_request(
  p_request_id uuid,
  p_action text,
  p_admin_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_req        RECORD;
  v_tenant_id  uuid;
  v_is_master  boolean := false;
  v_action     text := upper(btrim(COALESCE(p_action, '')));
BEGIN
  IF NOT public.is_master() THEN
    RAISE EXCEPTION 'Acesso negado: apenas o Admin Master pode resolver solicitações.';
  END IF;

  SELECT * INTO v_req
    FROM public.data_deletion_requests
   WHERE id = p_request_id
   LIMIT 1;

  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Solicitação não encontrada.';
  END IF;

  IF v_action = 'APPROVE_AND_DELETE' THEN
    SELECT t.id, COALESCE(t.is_master, false)
      INTO v_tenant_id, v_is_master
      FROM public.tenants t
     WHERE lower(t.email) = lower(v_req.email)
     LIMIT 1;

    IF v_is_master THEN
      RAISE EXCEPTION 'Não é permitido excluir a conta Admin Master.';
    END IF;

    IF v_tenant_id IS NOT NULL THEN
      PERFORM public.admin_delete_tenant(v_tenant_id);
    END IF;

    UPDATE public.data_deletion_requests
       SET status = 'COMPLETED',
           processed_at = now(),
           processed_by = auth.uid(),
           admin_notes = COALESCE(NULLIF(btrim(COALESCE(p_admin_notes, '')), ''), 'Conta e dados excluídos pelo Admin Master.')
     WHERE id = p_request_id;

  ELSIF v_action = 'MARK_COMPLETED' THEN
    UPDATE public.data_deletion_requests
       SET status = 'COMPLETED',
           processed_at = now(),
           processed_by = auth.uid(),
           admin_notes = NULLIF(btrim(COALESCE(p_admin_notes, '')), '')
     WHERE id = p_request_id;

  ELSIF v_action = 'REJECT' THEN
    UPDATE public.data_deletion_requests
       SET status = 'REJECTED',
           processed_at = now(),
           processed_by = auth.uid(),
           admin_notes = NULLIF(btrim(COALESCE(p_admin_notes, '')), '')
     WHERE id = p_request_id;

  ELSE
    RAISE EXCEPTION 'Ação inválida: %', p_action;
  END IF;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.admin_resolve_data_deletion_request(uuid, text, text) TO authenticated;

COMMIT;
