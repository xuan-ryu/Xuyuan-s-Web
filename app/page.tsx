import { site } from "@/data/site";
import { projectCatalog } from "@/data/project-catalog";
import { BambooHero } from "@/components/bamboo-hero";
import KoiPondScene from "@/components/koi-pond-lazy";
import { FeaturedGate } from "@/components/featured-gate";
import { KoiLotusFrame } from "@/components/fg-lotus-layer";
import { KoiHowOverlay } from "@/components/koi-how-overlay";

export default function Home() {
  const liteScenesEnabled = process.env.NEXT_PUBLIC_LITE_SCENES === "1";

  return (
    <>
      <BambooHero lite={liteScenesEnabled} />

      <div id="featured" style={{ backgroundColor: "#020305" }}>
        <FeaturedGate
          projects={projectCatalog.all}
          continuationText={site.homeHow.continueHint}
        />
      </div>

      {/* The pond hosts How I Work: after a few feed drops, the title + method
          cards surface over the
          water. The old #value screens/vase/bamboo collage is retired — its
          markup is preserved at git tag backup/home-how-screens. */}
      <section
        id="value"
        className="home-koi-section koi-has-how"
        aria-label="Interactive koi pond"
      >
        <div className="home-koi-frame">
          <div className="home-koi-inner" data-nav-dark>
            {!liteScenesEnabled ? (
              <KoiPondScene
                eyebrow="INTERLUDE / INK ECOSYSTEM"
                titleMain="A small pond"
                titleSub="for the wandering eye"
                tag={site.homeHow.feedHint}
                feedText={site.homeHow.feedText}
                showScrollTip
                introDurationMs={800}
                heroBoxXvw={50}
              />
            ) : null}
            {!liteScenesEnabled ? <KoiLotusFrame /> : null}
          </div>
        </div>
        <KoiHowOverlay
          title="How I Work"
          methods={site.workMethods}
          forceReveal={liteScenesEnabled}
        />
      </section>
    </>
  );
}
