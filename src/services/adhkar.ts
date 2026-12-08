// Curated morning (ṣabāḥ) and evening (masāʾ) adhkār, bundled so the checklist works
// fully offline. Translations are a close rendering of the meaning, not a scholarly
// translation; references name the collection the adhkār are widely reported in.

export type Dhikr = {
  id: string;
  arabic: string;
  translation: string;
  count: number;
  ref: string;
};

const AYAT_AL_KURSI =
  "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ";
const AYAT_AL_KURSI_EN =
  "Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is before them and what will be after them, and they encompass nothing of His knowledge except what He wills. His Kursī extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.";

const SAYYID_AL_ISTIGHFAR =
  "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ";
const SAYYID_AL_ISTIGHFAR_EN =
  "O Allah, You are my Lord, there is no deity but You. You created me and I am Your servant. I keep Your covenant and my pledge to You as much as I am able. I seek refuge in You from the evil I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me — for none forgives sins but You.";

const HASBIYALLAH =
  "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ";
const HASBIYALLAH_EN =
  "Allah is sufficient for me; there is no deity but Him. In Him I put my trust, and He is the Lord of the Mighty Throne.";

const BISMILLAH =
  "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ";
const BISMILLAH_EN =
  "In the name of Allah, with whose name nothing on earth or in the heaven can cause harm; and He is the All-Hearing, the All-Knowing.";

const RADITU =
  "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا";
const RADITU_EN =
  "I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad ﷺ as my Prophet.";

const AFINI =
  "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ";
const AFINI_EN =
  "O Allah, grant my body health; O Allah, grant my hearing health; O Allah, grant my sight health. There is no deity but You.";

const TASBIH = "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ";
const TASBIH_EN = "Glory be to Allah and praise be to Him.";

const TAHLEEL =
  "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ";
const TAHLEEL_EN =
  "There is no deity but Allah, alone, without any partner. His is the dominion and His is the praise, and He is able to do all things.";

// Shared across morning and evening; the two lists differ only in the أَصْبَحْ / أَمْسَى
// wordings below and in the order they are presented.
export const MORNING: Dhikr[] = [
  { id: "m-kursi", arabic: AYAT_AL_KURSI, translation: AYAT_AL_KURSI_EN, count: 1, ref: "Al-Baqarah 2:255" },
  { id: "m-istighfar", arabic: SAYYID_AL_ISTIGHFAR, translation: SAYYID_AL_ISTIGHFAR_EN, count: 1, ref: "Al-Bukhārī" },
  {
    id: "m-mulk",
    arabic:
      "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    translation:
      "We have entered the morning and the dominion belongs to Allah. All praise is for Allah. There is no deity but Allah alone, without any partner. His is the dominion and His is the praise, and He is able to do all things.",
    count: 1,
    ref: "Muslim",
  },
  {
    id: "m-hamd",
    arabic:
      "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ",
    translation:
      "O Allah, by You we enter the morning and by You we enter the evening, by You we live and by You we die, and to You is the resurrection.",
    count: 1,
    ref: "Tirmidhī",
  },
  { id: "m-hasbi", arabic: HASBIYALLAH, translation: HASBIYALLAH_EN, count: 7, ref: "Abū Dāwūd" },
  { id: "m-bismillah", arabic: BISMILLAH, translation: BISMILLAH_EN, count: 3, ref: "Abū Dāwūd, Tirmidhī" },
  { id: "m-raditu", arabic: RADITU, translation: RADITU_EN, count: 3, ref: "Abū Dāwūd, Tirmidhī" },
  { id: "m-afini", arabic: AFINI, translation: AFINI_EN, count: 3, ref: "Abū Dāwūd" },
  { id: "m-tasbih", arabic: TASBIH, translation: TASBIH_EN, count: 100, ref: "Muslim" },
  { id: "m-tahleel", arabic: TAHLEEL, translation: TAHLEEL_EN, count: 10, ref: "Al-Bukhārī" },
];

export const EVENING: Dhikr[] = MORNING.map((d) => {
  if (d.id === "m-mulk")
    return {
      ...d,
      id: "e-mulk",
      arabic:
        "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
      translation:
        "We have entered the evening and the dominion belongs to Allah. All praise is for Allah. There is no deity but Allah alone, without any partner. His is the dominion and His is the praise, and He is able to do all things.",
    };
  if (d.id === "m-hamd")
    return {
      ...d,
      id: "e-hamd",
      arabic:
        "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ",
      translation:
        "O Allah, by You we enter the evening and by You we enter the morning, by You we live and by You we die, and to You is the final return.",
    };
  return { ...d, id: d.id.replace(/^m-/, "e-") };
});

export const ADHKAR_SETS = { morning: MORNING, evening: EVENING } as const;
export type AdhkarSetId = keyof typeof ADHKAR_SETS;
