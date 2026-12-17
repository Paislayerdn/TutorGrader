"use client";

import { useState } from "react";

import Modal from "@/components/Modal";
import { OutputComparison } from "@/domain/problem/version/OutputComparison";

import styles from "./OutputComparisonInfo.module.css";

type Example = {
	expected: string;
	actual: string;
	matches: boolean;
};

const details: Record<OutputComparison, { description: string; examples: Example[] }> = {
	[OutputComparison.EXACT]: {
		description: "The complete output must match exactly. Spaces, tabs, and line breaks all count.",
		examples: [
			{ expected: "Hello\n", actual: "Hello\n", matches: true },
			{ expected: "Hello\n", actual: "Hello", matches: false },
		],
	},
	[OutputComparison.TRIM]: {
		description: "Leading and trailing whitespace is removed before comparing. Whitespace inside the output must still match exactly.",
		examples: [
			{ expected: "Hello\n", actual: "  Hello  \n", matches: true },
			{ expected: "1 2", actual: "1  2", matches: false },
		],
	},
	[OutputComparison.FREE]: {
		description: "Expected whitespace-separated tokens must appear in the actual output in the same order. Other actual tokens are ignored.",
		examples: [
			{ expected: "1 2 3", actual: "1 99 2 3", matches: true },
			{ expected: "1 2 3", actual: "1 3 2", matches: false },
		],
	},
};

type Props = {
	comparison: OutputComparison;
};

export default function OutputComparisonInfo({ comparison }: Props) {
	const [isOpen, setIsOpen] = useState(false);
	const mode = details[comparison];
	const close = () => setIsOpen(false);

	return (
		<>
			<button
				type="button"
				className={styles.modeButton}
				aria-haspopup="dialog"
				aria-label={`Explain ${comparison} output comparison`}
				onClick={() => setIsOpen(true)}
			>
				{comparison}
			</button>
			{isOpen && (
				<Modal
					onClose={close}
					overlayClassName={styles.overlay}
					modalClassName={styles.modal}
					labelledBy="output-comparison-title"
				>
					<header className={styles.modalHeader}>
						<div>
							<p className={styles.eyebrow}>OUTPUT COMPARISON</p>
							<h2 id="output-comparison-title">{comparison}</h2>
						</div>
						<button
							type="button"
							className={styles.closeButton}
							onClick={close}
							aria-label="Close output comparison details"
						>
							×
						</button>
					</header>
					<div className={styles.modalBody}>
						<p className={styles.description}>{mode.description}</p>
						<section className={styles.examples} aria-label="Examples">
							<h3>Examples</h3>
							<p className={styles.note}>Each output is shown as a quoted string; <code>\n</code> means a line break.</p>
							<div className={styles.tableScroll}>
								<table className={styles.exampleTable}>
									<thead>
										<tr>
											<th scope="col">Expected</th>
											<th scope="col">Program output</th>
											<th scope="col">Result</th>
										</tr>
									</thead>
									<tbody>
										{mode.examples.map((example, index) => (
											<tr key={`${example.expected}-${index}`}>
												<td><code>{JSON.stringify(example.expected)}</code></td>
												<td><code>{JSON.stringify(example.actual)}</code></td>
												<td data-matches={example.matches}>
													{example.matches ? "Correct" : "Incorrect"}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</section>
					</div>
				</Modal>
			)}
		</>
	);
}
