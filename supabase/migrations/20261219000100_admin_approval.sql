BEGIN;

-- =====================================================
-- 1. Admin Accounts
-- =====================================================

CREATE TABLE public.admin_accounts (
    admin_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR NOT NULL,
    full_name VARCHAR NOT NULL DEFAULT 'PetStay Administrator',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX admin_accounts_username_unique
    ON public.admin_accounts (LOWER(username));

ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_accounts
    FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.admin_accounts TO service_role;

-- Initial Admin account.
-- Password is configured in environment variables, never stored here.
INSERT INTO public.admin_accounts (username, full_name)
VALUES ('admin', 'PetStay Administrator')
ON CONFLICT (LOWER(username)) DO NOTHING;


-- =====================================================
-- 2. Property Approval Foreign Keys
-- Requires the core properties and property_approval_logs
-- tables to exist before this migration.
-- =====================================================

ALTER TABLE public.properties
    DROP CONSTRAINT IF EXISTS properties_approved_by_fkey;

ALTER TABLE public.properties
    ADD CONSTRAINT properties_approved_by_fkey
    FOREIGN KEY (approved_by)
    REFERENCES public.admin_accounts(admin_id)
    ON DELETE SET NULL;

ALTER TABLE public.property_approval_logs
    DROP CONSTRAINT IF EXISTS property_approval_logs_administrator_id_fkey;

ALTER TABLE public.property_approval_logs
    ADD CONSTRAINT property_approval_logs_administrator_id_fkey
    FOREIGN KEY (administrator_id)
    REFERENCES public.admin_accounts(admin_id)
    ON DELETE RESTRICT;


-- =====================================================
-- 3. Admin Property Review RPC
-- =====================================================

CREATE OR REPLACE FUNCTION public.admin_review_property(
    p_property_id UUID,
    p_admin_username TEXT,
    p_new_status TEXT,
    p_remarks TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_admin_id UUID;
    v_previous_status VARCHAR;
BEGIN
    -- Validate the requested status.
    IF p_new_status IS DISTINCT FROM 'Approved'
       AND p_new_status IS DISTINCT FROM 'Rejected' THEN
        RAISE EXCEPTION 'Invalid approval status';
    END IF;

    -- Validate remarks length.
    IF p_remarks IS NOT NULL AND LENGTH(p_remarks) > 1000 THEN
        RAISE EXCEPTION 'Remarks must not exceed 1000 characters';
    END IF;

    -- Rejection requires a reason.
    IF p_new_status = 'Rejected'
       AND NULLIF(TRIM(p_remarks), '') IS NULL THEN
        RAISE EXCEPTION 'Remarks are required when rejecting a property';
    END IF;

    -- Find the administrator account.
    SELECT a.admin_id
    INTO v_admin_id
    FROM public.admin_accounts AS a
    WHERE LOWER(a.username) = LOWER(TRIM(p_admin_username));

    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'Administrator account not found';
    END IF;

    -- Lock the property to prevent concurrent reviews.
    SELECT p.approval_status
    INTO v_previous_status
    FROM public.properties AS p
    WHERE p.property_id = p_property_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Property not found';
    END IF;

    IF v_previous_status <> 'Pending' THEN
        RAISE EXCEPTION 'Property is no longer pending review';
    END IF;

    -- Update property approval status.
    UPDATE public.properties
    SET
        approval_status = p_new_status,
        approved_by = v_admin_id,
        approved_at = NOW()
    WHERE property_id = p_property_id;

    -- Record approval history.
    INSERT INTO public.property_approval_logs (
        property_id,
        administrator_id,
        previous_status,
        new_status,
        remarks
    )
    VALUES (
        p_property_id,
        v_admin_id,
        v_previous_status,
        p_new_status,
        NULLIF(TRIM(p_remarks), '')
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'property_id', p_property_id,
        'administrator_id', v_admin_id,
        'previous_status', v_previous_status,
        'new_status', p_new_status
    );
END;
$$;

-- Only the server-side service role can execute this RPC.
REVOKE ALL ON FUNCTION public.admin_review_property(
    UUID, TEXT, TEXT, TEXT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_review_property(
    UUID, TEXT, TEXT, TEXT
) TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
