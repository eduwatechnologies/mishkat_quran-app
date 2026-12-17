import { ShareCardModal } from "./ShareCardModal";
import { Hadith, NAWAWI_COUNT, NAWAWI_NAME } from "@/api/hadith";

type Props = {
  visible: boolean;
  hadith: Hadith | null;
  onClose: () => void;
};

export function ShareHadithModal({ visible, hadith, onClose }: Props) {
  return (
    <ShareCardModal
      visible={visible}
      onClose={onClose}
      heading={NAWAWI_NAME}
      headerRight={hadith ? `Hadith ${hadith.number}/${NAWAWI_COUNT}` : undefined}
      arabic={hadith?.arabic ?? ""}
      body={hadith?.english ?? ""}
      badge="Hadith of the Day"
      maxBodyLines={8}
      shareLabel="Share hadith"
    />
  );
}
