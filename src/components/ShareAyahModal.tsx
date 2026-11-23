import { ShareCardModal } from "./ShareCardModal";

type Props = {
  visible: boolean;
  surahName: string;
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
  onClose: () => void;
};

export function ShareAyahModal({ visible, surahName, surah, ayah, arabic, translation, onClose }: Props) {
  return (
    <ShareCardModal
      visible={visible}
      onClose={onClose}
      headerRight={surahName}
      arabic={arabic}
      body={translation}
      badge={`Quran ${surah}:${ayah}`}
      maxBodyLines={6}
      shareLabel="Share ayah"
    />
  );
}
