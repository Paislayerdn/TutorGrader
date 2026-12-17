import styles from "./ProblemSummary.module.css";

type Props = {
	name: string;
	difficulty: string | null;
	description: string | null;
};

function summarizeDescription(description: string | null): string {
	const text = description?.trim() || "No description provided.";
	const characters = Array.from(text);
	return characters.length > 100
		? `${characters.slice(0, 100).join("").trimEnd()}...`
		: text;
}

export default function ProblemSummary({ name, difficulty, description }: Props) {
	return (
		<div className={styles.summary}>
			<div className={styles.titleLine}>
				<h2 className={styles.name}>{name}</h2>
				<span className={styles.separator} aria-hidden="true">·</span>
				<span className={styles.difficulty}>
					{difficulty ?? "Unspecified difficulty"}
				</span>
			</div>
			<p className={styles.description}>{summarizeDescription(description)}</p>
		</div>
	);
}
