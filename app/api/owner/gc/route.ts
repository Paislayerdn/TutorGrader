import { NextResponse } from "next/server";

import { requireApiUser, route } from "@/lib/http";

export const runtime = "nodejs";

export const POST = route(async () => {
	const user = await requireApiUser();

	if (!user.canRunGarbageCollection) {
		return NextResponse.json(
			{ error: "Owner permission required." },
			{ status: 403 },
		);
	}

	const url = process.env.SUPABASE_URL;
	const secretKey = process.env.SUPABASE_SECRET_KEY;
	const garbageCollectionSecret = process.env.GARBAGE_COLLECTION_SECRET;

	if (!url || !secretKey || !garbageCollectionSecret) {
		return NextResponse.json(
			{ error: "Garbage collector is not configured." },
			{ status: 500 },
		);
	}

	try {
		const response = await fetch(
			`${url.replace(/\/+$/, "")}/functions/v1/garbage-collect-canonical-content`,
			{
				method: "POST",
				headers: {
					apikey: secretKey,
					"x-tutorgrader-gc-secret": garbageCollectionSecret,
					"Content-Type": "application/json",
				},
				body: "{}",
				cache: "no-store",
			},
		);

		const result: unknown = await response.json().catch (() => ({
			error: "The garbage collector returned an invalid response.",
		}));

		return NextResponse.json(result, {
			status: response.status,
		});
	} catch (error) {
		console.error("Garbage collection request failed:", error);

		return NextResponse.json(
			{ error: "Unable to contact the garbage collector." },
			{ status: 502 },
		);
	}
});
