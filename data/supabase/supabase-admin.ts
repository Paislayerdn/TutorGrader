import "server-only";

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl) {
	throw new Error("SUPABASE_URL is not configured.");
}

let parsedSupabaseUrl: URL;

try {
	parsedSupabaseUrl = new URL(supabaseUrl);
} catch {
	throw new Error("SUPABASE_URL must be a valid HTTP or HTTPS URL.");
}

if (!['http:', 'https:'].includes(parsedSupabaseUrl.protocol)) {
	throw new Error("SUPABASE_URL must be an HTTP or HTTPS URL.");
}

if (!supabaseSecretKey?.startsWith("sb_secret_")) {
	throw new Error("SUPABASE_SECRET_KEY must be a Supabase secret API key.");
}

export const supabaseAdmin = createClient(
	supabaseUrl,
	supabaseSecretKey,
	{
		global: {
			// Supabase's new secret keys are API keys, not JWTs. Keep the key in
			// `apikey` and remove supabase-js's default Bearer fallback.
			fetch: (input, init) => {
				const headers = new Headers(init?.headers);
				headers.delete("Authorization");

				return fetch(input, { ...init, headers });
			},
		},
		auth: {
			autoRefreshToken: false,
			persistSession: false,
		},
	}
);
