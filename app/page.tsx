import packageMetadata from "../package.json";

import styles from "./page.module.css";

const COPYRIGHT_START_YEAR = 2026;
const GITHUB_PACKAGE_URL =
	"https://raw.githubusercontent.com/Paislayerdn/TutorGrader/main/package.json";

async function getGitHubVersion(): Promise<string> {
	try {
		const response = await fetch(GITHUB_PACKAGE_URL, {
		next: { revalidate: 3600 },
		signal: AbortSignal.timeout(4000),
		});
		if (!response.ok) return `v${packageMetadata.version}`;

		const metadata: unknown = await response.json();
		if (
			typeof metadata === "object" &&
			metadata !== null &&
			"version" in metadata &&
			typeof metadata.version === "string" &&
			metadata.version.trim()
		) {
			return `v${metadata.version}`;
		}
	} catch {
		// Keep the homepage available when GitHub cannot be reached.
	}

	return `v${packageMetadata.version}`;
}

export default async function Home() {
	const currentYear = new Date().getFullYear();
	const copyrightYears = currentYear === COPYRIGHT_START_YEAR
		? `${COPYRIGHT_START_YEAR}`
		: `${COPYRIGHT_START_YEAR}–${currentYear}`;
	const version = await getGitHubVersion();

	return (
		<div className={styles.page}>
			<main className={styles.main}>
				<section className={styles.hero}>
					<p className={styles.eyebrow}>
						for 1/69 OBJECT-ORIENTED PROGRAMMING KMUTNB
					</p>

					<h1>
						Practice.
						<br />
						Submit.
						<br />
						<span>Learn.</span>
					</h1>

					<p className={styles.description}>
						TutorGrader is a learning and grading platform for
						programming exercises, built to help friends and close ones practice
						and understand computer programming.
					</p>
				</section>

				<section id="about" className={styles.about}>
					<p>
						A focused environment for writing code, submitting
						solutions, and learning from the results.
					</p>
				</section>
			</main>

			<footer className={styles.footer}>
				<span>© {copyrightYears} TutorGrader {version}</span>
				<span>Computer Programming by Wongsathon</span>
			</footer>
		</div>
	);
}
