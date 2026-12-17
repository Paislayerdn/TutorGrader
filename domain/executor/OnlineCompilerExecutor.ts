import type { CompilationRequest } from "./CompilationRequest";
import type { ExecutionRequest } from "./ExecutionRequest";
import type { ExecutionError } from "./ExecutionError";
import type { ExecutionResult } from "./ExecutionResult";
import type { Executor } from "./Executor";
import { TestVerdict } from "@/domain/submission/TestVerdict";
import { DIAGNOSTIC_MAX_LENGTH } from "./diagnostics";

export type OnlineCompilerTestCase = {
	input: string;
	expectedOutput: string;
};

export type OnlineCompilerTestResult = {
	verdict: string;
	output?: string;
	error?: string;
	time?: string | number;
	memory?: string | number;
	exit_code?: number;
	signal?: string | null;
	truncated?: boolean;
};

export type OnlineCompilerTestRun =
	| {
		ok: true;
		compileError: string | null;
		tests: OnlineCompilerTestResult[];
	}
	| { ok: false; error: ExecutionError };

type OnlineCompilerResponse = {
	compile_error?: unknown;
	tests?: unknown;
	error?: unknown;
};

const API_URL = "https://api.onlinecompiler.io/api/run-tests/";
const REQUEST_TIMEOUT_MS = 65_000;
const PROVIDER_MAX_TIME_LIMIT_MS = 30_000;
const PROVIDER_REQUEST_BUDGET_MS = 60_000;
const PROVIDER_LAST_START_DEADLINE_MS = 45_000;
const PROVIDER_TESTS_PER_ROUND = 4;
const PROVIDER_ROUND_OVERHEAD_MS = 3_000;

function maximumSafeBatchTimeLimitMs(testCount: number): number {
	if (testCount <= 0) return 0;

	const rounds = Math.ceil(testCount / PROVIDER_TESTS_PER_ROUND);
	const requestBudgetLimit = Math.floor(
		(PROVIDER_REQUEST_BUDGET_MS - rounds * PROVIDER_ROUND_OVERHEAD_MS) / rounds,
	);
	const lastRoundStartLimit = rounds <= 1
		? PROVIDER_MAX_TIME_LIMIT_MS
		: Math.floor(
			(PROVIDER_LAST_START_DEADLINE_MS - (rounds - 1) * PROVIDER_ROUND_OVERHEAD_MS) / (rounds - 1),
		);

	return Math.max(0, Math.min(
		PROVIDER_MAX_TIME_LIMIT_MS,
		requestBudgetLimit,
		lastRoundStartLimit,
	));
}

function createError(message: string, diagnostic: string | null = null): ExecutionError {
	return {
		kind: TestVerdict.PROVIDER_ERROR,
		message,
		diagnostic: diagnostic?.slice(0, DIAGNOSTIC_MAX_LENGTH) ?? null,
		executionTimeMs: null,
		memoryUsageKb: null,
	};
}

function asNumber(value: unknown): number | null {
	if (typeof value !== "number" && typeof value !== "string") return null;
	if (String(value).trim() === "") return null;
	const result = Number(value);
	return Number.isFinite(result) ? result : null;
}

export class OnlineCompilerExecutor implements Executor {
	async compile(request: CompilationRequest): Promise<ExecutionResult> {
		void request;
		return {
			success: false,
			error: createError("OnlineCompiler requires a visible test case to check compilation."),
		};
	}

	async execute(request: ExecutionRequest): Promise<ExecutionResult> {
		void request;
		return {
			success: false,
			error: createError("OnlineCompiler runs test cases as a batch."),
		};
	}

	async runTests(
		compilerId: string,
		sourceCode: string,
		testCases: OnlineCompilerTestCase[],
		timeLimitMs: number,
	): Promise<OnlineCompilerTestRun> {
		const apiKey = process.env.ONLINECOMPILER_API_KEY;
		if (!apiKey) {
			return { ok: false, error: createError("OnlineCompiler is not configured.") };
		}

		// Zero disables TutorGrader's own limit. OnlineCompiler still requires
		// a positive per-test limit, and the whole test batch must fit its
		// request budget, so choose the largest safe limit for this batch.
		const maximumBatchTimeLimitMs = maximumSafeBatchTimeLimitMs(testCases.length);
		if (
			timeLimitMs < 0 ||
			timeLimitMs > PROVIDER_MAX_TIME_LIMIT_MS ||
			maximumBatchTimeLimitMs === 0 ||
			(timeLimitMs > 0 && timeLimitMs > maximumBatchTimeLimitMs)
		) {
			return {
				ok: false,
				error: createError("OnlineCompiler cannot run this test batch within its request time budget."),
			};
		}
		const providerTimeLimitMs = timeLimitMs === 0
			? maximumBatchTimeLimitMs
			: timeLimitMs;

		let response: Response;
		try {
			response = await fetch(API_URL, {
				method: "POST",
				headers: {
					Authorization: apiKey,
					"Content-Type": "application/json",
					Accept: "application/json",
				},
				body: JSON.stringify({
					compiler: compilerId,
					code: sourceCode,
					tests: testCases.map(testCase => ({
						input: testCase.input,
						expected_output: testCase.expectedOutput,
						hidden: false,
					})),
				time_limit: providerTimeLimitMs / 1000,
				checker: "exact",
				stop_on_failure: false,
				}),
				signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
				cache: "no-store",
			});
		} catch (error) {
			console.error("OnlineCompiler request failed:", error);
			return { ok: false, error: createError("OnlineCompiler could not be reached or did not respond in time.") };
		}

		let body: OnlineCompilerResponse;
		try {
			body = await response.json() as OnlineCompilerResponse;
		} catch {
			return { ok: false, error: createError("OnlineCompiler returned an invalid response.") };
		}

		if (!response.ok) {
			const message = typeof body.error === "string" ? body.error : null;
			console.error("OnlineCompiler returned HTTP status:", response.status, message);
			return { ok: false, error: createError("OnlineCompiler returned an unsuccessful HTTP response.", message) };
		}

		if (!Array.isArray(body.tests)) {
			return { ok: false, error: createError("OnlineCompiler returned an invalid test result.") };
		}

		return {
			ok: true,
			compileError: typeof body.compile_error === "string" && body.compile_error
				? body.compile_error.slice(0, DIAGNOSTIC_MAX_LENGTH)
				: null,
			tests: body.tests.map((test: unknown) => {
				if (!test || typeof test !== "object") return { verdict: "internal_error" };
				const result = test as Record<string, unknown>;
				return {
					verdict: typeof result.verdict === "string" ? result.verdict : "internal_error",
					output: typeof result.output === "string" ? result.output : undefined,
					error: typeof result.error === "string" ? result.error : undefined,
					time: typeof result.time === "string" || typeof result.time === "number" ? result.time : undefined,
					memory: typeof result.memory === "string" || typeof result.memory === "number" ? result.memory : undefined,
					exit_code: typeof result.exit_code === "number" ? result.exit_code : undefined,
					signal: typeof result.signal === "string" ? result.signal : null,
					truncated: result.truncated === true,
				};
			}),
		};
	}

	static executionResult(test: OnlineCompilerTestResult, timeLimitMs: number, memoryLimitKb: number): ExecutionResult {
		const seconds = asNumber(test.time);
		const executionTimeMs = seconds === null ? null : Math.round(seconds * 1000);
		const reportedMemoryKb = asNumber(test.memory);
		const memoryUsageKb = reportedMemoryKb === null ? null : Math.round(reportedMemoryKb);
		const output = test.output;
		const diagnostic = test.error?.trim()
			? test.error.slice(0, DIAGNOSTIC_MAX_LENGTH)
			: null;

		if (test.truncated || output === undefined) {
			return { success: false, error: {
				kind: TestVerdict.PROVIDER_ERROR,
				message: test.truncated ? "OnlineCompiler truncated the test output." : "OnlineCompiler omitted the visible test output.",
				diagnostic,
				executionTimeMs,
				memoryUsageKb,
				output,
			} };
		}

		const kind = test.verdict === "time_limit_exceeded" ? TestVerdict.TIME_LIMIT
			: test.verdict === "memory_limit_exceeded" ? TestVerdict.MEMORY_LIMIT
			: test.verdict === "compilation_error" ? TestVerdict.COMPILE_ERROR
			: test.verdict === "runtime_error" || test.verdict === "output_limit_exceeded" ? TestVerdict.RUNTIME_ERROR
			: test.verdict === "accepted" || test.verdict === "wrong_answer" ? null
			: TestVerdict.PROVIDER_ERROR;

		if (kind) {
			return { success: false, error: {
				kind,
				message: `OnlineCompiler test result: ${test.verdict}.`,
				diagnostic,
				executionTimeMs,
				memoryUsageKb,
				output,
			} };
		}

		if (timeLimitMs > 0 && executionTimeMs !== null && executionTimeMs > timeLimitMs) {
			return { success: false, error: {
				kind: TestVerdict.TIME_LIMIT, message: "The program exceeded the time limit.", diagnostic,
				executionTimeMs, memoryUsageKb, output,
			} };
		}
		if (memoryLimitKb > 0 && memoryUsageKb !== null && memoryUsageKb > memoryLimitKb) {
			return { success: false, error: {
				kind: TestVerdict.MEMORY_LIMIT, message: "The program exceeded the memory limit.", diagnostic,
				executionTimeMs, memoryUsageKb, output,
			} };
		}

		return {
			success: true,
			output,
			stderr: test.error ?? "",
			exitCode: test.exit_code ?? 0,
			executionTimeMs,
			memoryUsageKb,
		};
	}
}
