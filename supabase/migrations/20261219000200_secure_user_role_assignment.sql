CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    selected_role_id SMALLINT;
BEGIN
    selected_role_id := CASE
        WHEN NEW.raw_app_meta_data ->> 'account_type' = 'Property Owner'
            THEN 2
        ELSE 1
    END;

    INSERT INTO public.profiles (
        user_id, username, full_name, email
    )
    VALUES (
        NEW.id,
        NEW.raw_user_meta_data ->> 'username',
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'New User'),
        NEW.email
    );

    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.id, selected_role_id);

    RETURN NEW;
END;
$function$;