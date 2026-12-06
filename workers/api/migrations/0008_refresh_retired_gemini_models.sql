-- Move saved Gemini defaults and existing conversations off the retired 1.5 Flash model.
UPDATE provider_credentials
SET default_model = 'gemini-3.5-flash-lite', updated_at = CURRENT_TIMESTAMP
WHERE provider_type = 'gemini' AND default_model = 'gemini-1.5-flash';

UPDATE platform_provider_credentials
SET default_model = 'gemini-3.5-flash-lite', updated_at = CURRENT_TIMESTAMP
WHERE provider_type = 'gemini' AND default_model = 'gemini-1.5-flash';

UPDATE conversations
SET model = 'gemini-3.5-flash-lite', updated_at = CURRENT_TIMESTAMP
WHERE provider_type = 'gemini' AND model = 'gemini-1.5-flash';
