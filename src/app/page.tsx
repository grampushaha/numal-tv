import episodesData from "@/data/episodes.json";
import sharedMaterialsData from "@/data/shared-materials.json";
import noticePopupData from "@/data/notice-popup.json";
import type { Episode, SharedMaterial } from "@/types/episode";
import type { NoticePopupConfig } from "@/types/notice";
import AppShell from "@/components/AppShell";

export default function HomePage() {
  const episodes = episodesData as Episode[];
  const sharedMaterials = sharedMaterialsData as SharedMaterial[];
  const noticePopup = noticePopupData as NoticePopupConfig;
  return (
    <AppShell
      episodes={episodes}
      sharedMaterials={sharedMaterials}
      noticePopup={noticePopup}
    />
  );
}
