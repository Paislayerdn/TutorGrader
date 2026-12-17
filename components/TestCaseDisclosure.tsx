"use client";

import { useId, useState, type ReactNode } from "react";

import styles from "./TestCaseDisclosure.module.css";

type Props = {
	title: string;
	actions?: ReactNode;
	children: ReactNode;
};

export default function TestCaseDisclosure({ title, actions, children }: Props) {
	const [isOpen, setIsOpen] = useState(true);
	const contentId = useId();

	return (
		<article className={styles.card}>
			<header className={styles.header}>
				<button
					type="button"
					className={styles.toggle}
					aria-expanded={isOpen}
					aria-controls={contentId}
					onClick={() => setIsOpen(open => !open)}
				>
					<span>{title}</span>
					<span className={styles.chevron} aria-hidden="true">
						{isOpen ? "⌄" : "›"}
					</span>
				</button>
				{actions && <div className={styles.actions}>{actions}</div>}
			</header>
			<div id={contentId} className={styles.body} hidden={!isOpen}>
				{children}
			</div>
		</article>
	);
}
