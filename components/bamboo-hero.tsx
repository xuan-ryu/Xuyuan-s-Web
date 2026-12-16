// The pin contains both optical layers. The work anchor bypasses the screen travel.
import { site } from "@/data/site";
import { BambooLight } from "./bamboo-light";
import styles from "./bamboo.module.css";

export function BambooHero({ lite }: { lite: boolean }) {
  return (
    <section className={styles.stage} aria-labelledby="bamboo-title">
      <div className={styles.hero} data-hero-bg>
        <BambooLight lite={lite} />
        <div className={styles.title}>
          <h1 id="bamboo-title">{site.name}</h1>
          <p className="sr-only">{site.heroSub.replace(/\.$/, "")}</p>
        </div>
        <a href="#featured" className={styles.work}>
          <span className="sr-only">Selected work</span>
          <svg width="18" height="29" viewBox="0 0 18 29" fill="none" aria-hidden>
            <path d="M9 0v27m-7-8 7 8 7-8" stroke="currentColor" />
          </svg>
        </a>
      </div>
    </section>
  );
}
