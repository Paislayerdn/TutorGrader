"use client";

import { useState } from "react";

import Modal from "@/components/Modal";
import type { SubmissionHistoryItem } from "@/data/supabase/repositories/SubmissionHistoryRepo";
import StatusBadge from "./StatusBadge";
import { formatSubmissionDate, formatTestVerdict, getSubmissionLabel, getSubmissionLanguageLabel } from "./submission-formatters";

import styles from "./SubmissionDetailsModal.module.css";

type Props = {
	submission: SubmissionHistoryItem;
	onClose: () => void;
};

type CompilerOutput = {
	diagnostic: string | null;
	programOutput: string | null;
	judgingDiagnostic: string | null;
};

export default function SubmissionDetailsModal({
	submission,
	onClose,
}: Props) {
	const [compilerOutput, setCompilerOutput] = useState<CompilerOutput | null>(null);

	function openCompilerOutput(
		diagnostic: string | null,
		programOutput: string | null = null,
		judgingDiagnostic: string | null = null,
	) {
		setCompilerOutput({ diagnostic, programOutput, judgingDiagnostic });
	}

	return (
		<>
		<Modal
			onClose={onClose}
			closingDisabled={compilerOutput !== null}
			closeOnOverlayClick={false}
			overlayClassName={styles.overlay}
			modalClassName={styles.modal}
			labelledBy="submission-title"
		>
				<header className={styles.modalHeader}>
					<div>
						<p className={styles.eyebrow}>SUBMISSION DETAILS</p>

						<h2 id="submission-title" title={submission.id}>
							Submission #{submission.id.slice(0, 6)}…
						</h2>
					</div>

					<button
						type="button"
						className={styles.closeButton}
						onClick={onClose}
						aria-label="Close submission details"
					>
						×
					</button>
				</header>

				<div className={styles.modalBody}>
					<section className={styles.detailSection}>
						<h3>Problem</h3>

						<h4>
							{submission.problemName}

							<span className={styles.versionLine}>
								{" · "}Submitted against version{" "}
								{submission.versionNumber}
							</span>
						</h4>

						<p className={styles.detailDescription}>
							{submission.problemDescription ||
								"No description provided."}
						</p>
					</section>

					<section className={styles.detailSection}>
						<h3>Submission</h3>

						{(
							submission.status === "ERROR" ||
							submission.status === "INCOMPLETE" ||
							submission.compileDiagnostic
						) ? (
							<button
								type="button"
								className={styles.diagnosticButton}
								title="View Compiler Output"
								onClick={() => openCompilerOutput(
									submission.compileDiagnostic,
									null,
									submission.diagnostic,
								)}
							>
								<StatusBadge status={submission.status}>
									{getSubmissionLabel(submission)}
								</StatusBadge>
							</button>
						) : (
							<StatusBadge status={submission.status}>
								{getSubmissionLabel(submission)}
							</StatusBadge>
						)}

						<dl className={styles.metadata}>
							<div>
								<dt>Language</dt>
								<dd>{getSubmissionLanguageLabel(submission)}</dd>
							</div>

							<div>
								<dt>Submitted</dt>
								<dd>{formatSubmissionDate(submission.submittedAt)}</dd>
							</div>

							<div>
								<dt>Source file</dt>
								<dd>{submission.sourceFilename}</dd>
							</div>
						</dl>

						{submission.isDemoSource && (
							<p className={styles.demoNotice}>
								Demo fixture: the source file&apos;s metadata exists,
								but its contents have not been uploaded.
							</p>
						)}

						{submission.isDemoSource ? (
							<button
								type="button"
								className={styles.downloadButton}
								disabled
								title="This demo source file has no uploaded contents."
							>
								Download Source
							</button>
						) : (
							<a
								href={`/api/submissions/${submission.id}/source`}
								className={styles.downloadButton}
							>
								Download Source
							</a>
						)}
					</section>

					<section className={styles.detailSection}>
						<h3>Verdict</h3>

						{submission.testResults.length === 0 ? (
							<p className={styles.noResults}>
								No per-test results have been recorded for this
								attempt.
							</p>
						) : (
							<div className={styles.testTable}>
								<div className={styles.testTableHeader}>
									<span>Test</span>
									<span>Result</span>
									<span>Time</span>
									<span>Memory</span>
								</div>

								{submission.testResults.map(result => (
									<div
										key={result.testCaseOrder}
										className={styles.testTableRow}
									>
										<strong>#{result.testCaseOrder}</strong>

										{result.status === "PASS" ? (
											<StatusBadge status={result.status}>
												{formatTestVerdict(result.status)}
											</StatusBadge>
										) : (
											<button
												type="button"
												className={styles.diagnosticButton}
												title="View Compiler Output"
												aria-label={`View Compiler Output for test ${result.testCaseOrder}`}
								onClick={() => openCompilerOutput(result.diagnostic, result.output)}
											>
												<StatusBadge status={result.status}>
													{formatTestVerdict(result.status)}
												</StatusBadge>
											</button>
										)}

										<span>
											{result.executionTimeMs == null
												? "—"
												: `${result.executionTimeMs} ms`}
										</span>

										<span>
											{result.memoryUsageKb == null
												? "—"
												: `${result.memoryUsageKb} KB`}
										</span>
									</div>
								))}
							</div>
						)}
					</section>
				</div>
		</Modal>
		{compilerOutput !== null && (
			<Modal
				onClose={() => setCompilerOutput(null)}
				closeOnOverlayClick={false}
				overlayClassName={styles.compilerOverlay}
				modalClassName={styles.modal}
				labelledBy="compiler-output-title"
			>
				<header className={styles.modalHeader}>
					<div>
						<p className={styles.eyebrow}>ERROR DETAILS</p>
						<h2 id="compiler-output-title">Compiler Output</h2>
					</div>
					<button
						type="button"
						className={styles.closeButton}
						onClick={() => setCompilerOutput(null)}
						aria-label="Close Compiler Output"
					>
						×
					</button>
				</header>
				<div className={styles.modalBody}>
					{compilerOutput.diagnostic?.trim() ? (
						<section className={styles.outputSection}>
							<h3>Compiler Output</h3>
							<pre className={styles.compilerDiagnostic}>
								{compilerOutput.diagnostic}
							</pre>
						</section>
					) : (
						<p className={styles.noResults}>
							The compiler/runtime provider returned no diagnostic output.
						</p>
					)}
					{compilerOutput.judgingDiagnostic?.trim() && (
						<section className={styles.outputSection}>
							<h3>Judging Details</h3>
							<pre className={styles.compilerDiagnostic}>
								{compilerOutput.judgingDiagnostic}
							</pre>
						</section>
					)}
					{compilerOutput.programOutput !== null && (
						<section className={styles.outputSection}>
							<h3>Program Output</h3>
							<pre className={styles.compilerDiagnostic}>
								{compilerOutput.programOutput || "(empty output)"}
							</pre>
						</section>
					)}
				</div>
			</Modal>
		)}
		</>
	);
}
