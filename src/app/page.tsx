import episodesData from "@/data/episodes.json";
import sharedMaterialsData from "@/data/shared-materials.json";
import type { Episode, SharedMaterial } from "@/types/episode";
import AppShell from "@/components/AppShell";

export default function HomePage() {
  const episodes = episodesData as Episode[];
  const sharedMaterials = sharedMaterialsData as SharedMaterial[];
  return <AppShell episodes={episodes} sharedMaterials={sharedMaterials} />;
}
