/**
 * Central image registry.
 *
 * Every image reference in the mock data layer points at a key here, so the
 * whole catalogue can later be re-pointed at Firebase Storage URLs by editing
 * this single file.
 */
import hero from "@/assets/hero.jpg";
import editorial from "@/assets/editorial.jpg";
import catEarrings from "@/assets/cat-earrings.jpg";
import catNecklaces from "@/assets/cat-necklaces.jpg";
import catBracelets from "@/assets/cat-bracelets.jpg";
import catBangles from "@/assets/cat-bangles.jpg";
import catRings from "@/assets/cat-rings.jpg";
import catSets from "@/assets/cat-sets.jpg";
import pPearlStuds from "@/assets/p-pearl-studs.jpg";
import pHoops from "@/assets/p-hoops.jpg";
import pChoker from "@/assets/p-choker.jpg";
import pLayered from "@/assets/p-layered.jpg";
import pCuff from "@/assets/p-cuff.jpg";
import pKundanBangles from "@/assets/p-kundan-bangles.jpg";
import pStatementRing from "@/assets/p-statement-ring.jpg";
import pBridalSet from "@/assets/p-bridal-set.jpg";
import ocWedding from "@/assets/oc-wedding.jpg";
import ocFestive from "@/assets/oc-festive.jpg";
import ocParty from "@/assets/oc-party.jpg";
import ocEveryday from "@/assets/oc-everyday.jpg";
import ocGifting from "@/assets/oc-gifting.jpg";

export const img = {
  hero,
  editorial,
  earrings: catEarrings,
  necklaces: catNecklaces,
  bracelets: catBracelets,
  bangles: catBangles,
  rings: catRings,
  sets: catSets,
  pearlStuds: pPearlStuds,
  hoops: pHoops,
  choker: pChoker,
  layered: pLayered,
  cuff: pCuff,
  kundanBangles: pKundanBangles,
  statementRing: pStatementRing,
  bridalSet: pBridalSet,
  wedding: ocWedding,
  festive: ocFestive,
  party: ocParty,
  everyday: ocEveryday,
  gifting: ocGifting,
} as const;

export type ImageKey = keyof typeof img;

const ASSET_BASE_MAP: Record<string, string> = {
  hero,
  editorial,
  "cat-earrings": catEarrings,
  "cat-necklaces": catNecklaces,
  "cat-bracelets": catBracelets,
  "cat-bangles": catBangles,
  "cat-rings": catRings,
  "cat-sets": catSets,
  "p-pearl-studs": pPearlStuds,
  "p-hoops": pHoops,
  "p-choker": pChoker,
  "p-layered": pLayered,
  "p-cuff": pCuff,
  "p-kundan-bangles": pKundanBangles,
  "p-statement-ring": pStatementRing,
  "p-bridal-set": pBridalSet,
  "oc-wedding": ocWedding,
  "oc-festive": ocFestive,
  "oc-party": ocParty,
  "oc-everyday": ocEveryday,
  "oc-gifting": ocGifting,
};

/**
 * Remaps previously hashed production `/assets/<name>-<hash>.jpg` URLs stored
 * in Firestore to the active Vite dev/build asset URLs while leaving external,
 * R2/Supabase, and data URLs untouched.
 */
export function resolveAssetUrl(url: string): string {
  if (!url || typeof url !== "string") return url;
  const match = url.match(/^\/assets\/([a-z0-9-]+)-[A-Za-z0-9_-]{6,}\.(?:jpe?g|png|webp)$/i);
  if (match && match[1]) {
    const resolved = ASSET_BASE_MAP[match[1]];
    if (resolved) return resolved;
  }
  return url;
}
