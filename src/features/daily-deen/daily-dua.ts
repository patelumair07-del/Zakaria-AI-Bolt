export type DuaCategory = "guidance" | "forgiveness" | "family" | "knowledge" | "ease" | "provision" | "protection" | "wellbeing";

export interface DailyDuaEntry {
  id: string;
  title: string;
  category: DuaCategory;
  arabic: string;
  transliteration: string;
  meaning: string;
  context: string;
  reference: string;
  source: string;
}

export interface DuaPreferences {
  favoriteIds: string[];
  completedDayKeys: string[];
  showTransliteration: boolean;
}

export const DUA_CATEGORY_LABELS: Record<DuaCategory, string> = {
  guidance: "Guidance",
  forgiveness: "Forgiveness",
  family: "Family",
  knowledge: "Knowledge",
  ease: "Ease",
  provision: "Provision",
  protection: "Protection",
  wellbeing: "Wellbeing",
};

// Qur'anic duas only. Arabic text and references should be reviewed against the linked source.
// English meanings are concise paraphrases for the interface, not verbatim translations.
export const DAILY_DUAS: DailyDuaEntry[] = [
  {
    id: "good-here-hereafter",
    title: "Good in this life and the Hereafter",
    category: "wellbeing",
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    transliteration: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
    meaning: "Our Lord, grant us good in this world and in the Hereafter, and protect us from the Fire.",
    context: "A broad dua for goodness, wellbeing and ultimate success.",
    reference: "Qur'an 2:201",
    source: "https://quran.com/2/201",
  },
  {
    id: "steadfast-hearts",
    title: "Steadfast hearts after guidance",
    category: "guidance",
    arabic: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ",
    transliteration: "Rabbana la tuzigh qulubana ba'da idh hadaytana wa hab lana min ladunka rahmatan innaka antal-Wahhab.",
    meaning: "Our Lord, do not let our hearts turn away after You have guided us, and grant us mercy from You.",
    context: "A dua for remaining firm upon guidance and seeking Allah's mercy.",
    reference: "Qur'an 3:8",
    source: "https://quran.com/3/8",
  },
  {
    id: "forgive-us",
    title: "Forgiveness and mercy",
    category: "forgiveness",
    arabic: "رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ",
    transliteration: "Rabbana zalamna anfusana wa il-lam taghfir lana wa tarhamna lanakunanna minal-khasirin.",
    meaning: "Our Lord, we have wronged ourselves. If You do not forgive us and have mercy on us, we will be among the losers.",
    context: "A dua of repentance, humility and hope in Allah's mercy.",
    reference: "Qur'an 7:23",
    source: "https://quran.com/7/23",
  },
  {
    id: "speech-and-ease",
    title: "Ease, confidence and clear speech",
    category: "ease",
    arabic: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي يَفْقَهُوا قَوْلِي",
    transliteration: "Rabbi ishrah li sadri, wa yassir li amri, wahlul 'uqdatan min lisani, yafqahu qawli.",
    meaning: "My Lord, open my heart, make my task easy, and loosen the difficulty from my speech so people understand me.",
    context: "The dua of Musa عليه السلام when asking for ease and clarity before a difficult mission.",
    reference: "Qur'an 20:25–28",
    source: "https://quran.com/20/25-28",
  },
  {
    id: "increase-knowledge",
    title: "Increase me in knowledge",
    category: "knowledge",
    arabic: "رَبِّ زِدْنِي عِلْمًا",
    transliteration: "Rabbi zidni 'ilma.",
    meaning: "My Lord, increase me in knowledge.",
    context: "A short Qur'anic dua for beneficial growth in knowledge and understanding.",
    reference: "Qur'an 20:114",
    source: "https://quran.com/20/114",
  },
  {
    id: "yunus-distress",
    title: "Turning to Allah in distress",
    category: "protection",
    arabic: "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    transliteration: "La ilaha illa anta subhanaka inni kuntu minaz-zalimin.",
    meaning: "There is no god worthy of worship except You. Glory be to You; I have certainly done wrong.",
    context: "The supplication of Yunus عليه السلام in the darkness, combining tawhid, glorification and repentance.",
    reference: "Qur'an 21:87",
    source: "https://quran.com/21/87",
  },
  {
    id: "family-comfort",
    title: "A family that brings comfort",
    category: "family",
    arabic: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا",
    transliteration: "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a'yunin waj'alna lil-muttaqina imama.",
    meaning: "Our Lord, grant us spouses and children who are a comfort to our eyes, and make us examples for the righteous.",
    context: "A dua for family righteousness, comfort and good example rather than status alone.",
    reference: "Qur'an 25:74",
    source: "https://quran.com/25/74",
  },
  {
    id: "parents-believers",
    title: "Forgiveness for parents and believers",
    category: "forgiveness",
    arabic: "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ",
    transliteration: "Rabbanaghfir li wa liwalidayya wa lil-mu'minina yawma yaqumul-hisab.",
    meaning: "Our Lord, forgive me, my parents and the believers on the Day the account is established.",
    context: "A dua that includes oneself, one's parents and the believers.",
    reference: "Qur'an 14:41",
    source: "https://quran.com/14/41",
  },
  {
    id: "need-provision",
    title: "Need and provision",
    category: "provision",
    arabic: "رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ",
    transliteration: "Rabbi inni lima anzalta ilayya min khayrin faqir.",
    meaning: "My Lord, I am truly in need of whatever good You send down to me.",
    context: "A humble dua for Allah's good and provision, made by Musa عليه السلام after helping others.",
    reference: "Qur'an 28:24",
    source: "https://quran.com/28/24",
  },
  {
    id: "accept-our-deeds",
    title: "Accept our deeds",
    category: "guidance",
    arabic: "رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ",
    transliteration: "Rabbana taqabbal minna innaka Antas-Sami'ul-'Alim.",
    meaning: "Our Lord, accept from us. You are truly the All-Hearing, All-Knowing.",
    context: "Ibrahim and Isma'il عليهما السلام made this dua while raising the foundations of the Ka'bah.",
    reference: "Qur'an 2:127",
    source: "https://quran.com/2/127",
  },
  {
    id: "submission-and-repentance",
    title: "Submission and accepted repentance",
    category: "guidance",
    arabic: "رَبَّنَا وَاجْعَلْنَا مُسْلِمَيْنِ لَكَ وَمِنْ ذُرِّيَّتِنَا أُمَّةً مُسْلِمَةً لَكَ وَأَرِنَا مَنَاسِكَنَا وَتُبْ عَلَيْنَا إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ",
    transliteration: "Rabbana waj'alna muslimayni laka wa min dhurriyyatina ummatan muslimatan laka wa arina manasikana wa tub 'alayna innaka Antat-Tawwabur-Rahim.",
    meaning: "Our Lord, make us devoted to You, make from our descendants a community devoted to You, show us our rites, and turn to us in mercy.",
    context: "A dua of Ibrahim and Isma'il عليهما السلام for sincere submission, worship and repentance.",
    reference: "Qur'an 2:128",
    source: "https://quran.com/2/128",
  },
  {
    id: "patience-and-firmness",
    title: "Patience and firmness",
    category: "protection",
    arabic: "رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا وَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ",
    transliteration: "Rabbana afrigh 'alayna sabran wa thabbit aqdamana wansurna 'alal-qawmil-kafirin.",
    meaning: "Our Lord, pour upon us patience, make our steps firm, and grant us victory over the disbelieving people.",
    context: "A Qur'anic prayer for patience and steadiness in a moment of fear and confrontation.",
    reference: "Qur'an 2:250",
    source: "https://quran.com/2/250",
  },
  {
    id: "righteous-offspring-zakariyya",
    title: "Righteous offspring",
    category: "family",
    arabic: "رَبِّ هَبْ لِي مِنْ لَدُنْكَ ذُرِّيَّةً طَيِّبَةً إِنَّكَ سَمِيعُ الدُّعَاءِ",
    transliteration: "Rabbi hab li min ladunka dhurriyyatan tayyibatan innaka Sami'ud-du'a.",
    meaning: "My Lord, grant me from You righteous offspring. You are truly the Hearer of prayer.",
    context: "The dua of Zakariyya عليه السلام when asking Allah for righteous offspring.",
    reference: "Qur'an 3:38",
    source: "https://quran.com/3/38",
  },
  {
    id: "among-the-witnesses",
    title: "Count us among the witnesses",
    category: "guidance",
    arabic: "رَبَّنَا آمَنَّا بِمَا أَنْزَلْتَ وَاتَّبَعْنَا الرَّسُولَ فَاكْتُبْنَا مَعَ الشَّاهِدِينَ",
    transliteration: "Rabbana amanna bima anzalta wattaba'nar-rasula faktubna ma'ash-shahidin.",
    meaning: "Our Lord, we believe in what You revealed and follow the messenger, so count us among the witnesses.",
    context: "A prayer expressing faith in revelation and commitment to following the messenger.",
    reference: "Qur'an 3:53",
    source: "https://quran.com/3/53",
  },
  {
    id: "forgive-excesses-firmness",
    title: "Forgive our excesses and make us firm",
    category: "forgiveness",
    arabic: "رَبَّنَا اغْفِرْ لَنَا ذُنُوبَنَا وَإِسْرَافَنَا فِي أَمْرِنَا وَثَبِّتْ أَقْدَامَنَا وَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ",
    transliteration: "Rabbana-ghfir lana dhunubana wa israfana fi amrina wa thabbit aqdamana wansurna 'alal-qawmil-kafirin.",
    meaning: "Our Lord, forgive our sins and excesses, make our steps firm, and grant us victory over the disbelieving people.",
    context: "A prayer combining repentance with a request for steadiness under pressure.",
    reference: "Qur'an 3:147",
    source: "https://quran.com/3/147",
  },
  {
    id: "creation-not-in-vain",
    title: "Your creation is not in vain",
    category: "protection",
    arabic: "رَبَّنَا مَا خَلَقْتَ هَذَا بَاطِلًا سُبْحَانَكَ فَقِنَا عَذَابَ النَّارِ",
    transliteration: "Rabbana ma khalaqta hadha batilan subhanaka faqina 'adhaban-nar.",
    meaning: "Our Lord, You did not create this without purpose. Glory be to You, so protect us from the punishment of the Fire.",
    context: "A dua connected to reflection on the creation of the heavens and the earth.",
    reference: "Qur'an 3:191",
    source: "https://quran.com/3/191",
  },
  {
    id: "forgive-and-join-righteous",
    title: "Forgive us and join us with the righteous",
    category: "forgiveness",
    arabic: "رَبَّنَا فَاغْفِرْ لَنَا ذُنُوبَنَا وَكَفِّرْ عَنَّا سَيِّئَاتِنَا وَتَوَفَّنَا مَعَ الْأَبْرَارِ",
    transliteration: "Rabbana faghfir lana dhunubana wa kaffir 'anna sayyi'atina wa tawaffana ma'al-abrar.",
    meaning: "Our Lord, forgive our sins, erase our misdeeds, and let us die among the righteous.",
    context: "Part of the prayer of believers who respond to the call to faith.",
    reference: "Qur'an 3:193",
    source: "https://quran.com/3/193",
  },
  {
    id: "deliver-from-oppression",
    title: "Deliver us from oppression",
    category: "protection",
    arabic: "رَبَّنَا أَخْرِجْنَا مِنْ هَذِهِ الْقَرْيَةِ الظَّالِمِ أَهْلُهَا وَاجْعَلْ لَنَا مِنْ لَدُنْكَ وَلِيًّا وَاجْعَلْ لَنَا مِنْ لَدُنْكَ نَصِيرًا",
    transliteration: "Rabbana akhrijna min hadhihil-qaryatiz-zalimi ahluha waj'al lana min ladunka waliyyan waj'al lana min ladunka nasira.",
    meaning: "Our Lord, rescue us from this place of oppression and grant us from You a protector and a helper.",
    context: "The Qur'an records this plea from oppressed men, women and children seeking deliverance.",
    reference: "Qur'an 4:75",
    source: "https://quran.com/4/75",
  },
  {
    id: "faith-and-witness",
    title: "Faith and witness",
    category: "guidance",
    arabic: "رَبَّنَا آمَنَّا فَاكْتُبْنَا مَعَ الشَّاهِدِينَ",
    transliteration: "Rabbana amanna faktubna ma'ash-shahidin.",
    meaning: "Our Lord, we believe, so count us among the witnesses.",
    context: "A concise Qur'anic expression of faith and willingness to testify to the truth.",
    reference: "Qur'an 5:83",
    source: "https://quran.com/5/83",
  },
  {
    id: "patience-until-death",
    title: "Patience and a faithful end",
    category: "protection",
    arabic: "رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَتَوَفَّنَا مُسْلِمِينَ",
    transliteration: "Rabbana afrigh 'alayna sabran wa tawaffana muslimin.",
    meaning: "Our Lord, pour upon us patience and let us die in submission to You.",
    context: "A prayer for patience and faithfulness in the face of severe intimidation.",
    reference: "Qur'an 7:126",
    source: "https://quran.com/7/126",
  },
  {
    id: "not-a-trial-for-oppressors",
    title: "Do not make us a trial for oppressors",
    category: "protection",
    arabic: "رَبَّنَا لَا تَجْعَلْنَا فِتْنَةً لِلْقَوْمِ الظَّالِمِينَ",
    transliteration: "Rabbana la taj'alna fitnatan lil-qawmiz-zalimin.",
    meaning: "Our Lord, do not make us a trial for the wrongdoing people.",
    context: "A prayer of believers who place their trust in Allah while facing oppression.",
    reference: "Qur'an 10:85",
    source: "https://quran.com/10/85",
  },
  {
    id: "refuge-from-ignorant-requests",
    title: "Refuge from asking without knowledge",
    category: "knowledge",
    arabic: "رَبِّ إِنِّي أَعُوذُ بِكَ أَنْ أَسْأَلَكَ مَا لَيْسَ لِي بِهِ عِلْمٌ وَإِلَّا تَغْفِرْ لِي وَتَرْحَمْنِي أَكُنْ مِنَ الْخَاسِرِينَ",
    transliteration: "Rabbi inni a'udhu bika an as'alaka ma laysa li bihi 'ilm, wa illa taghfir li wa tarhamni akun minal-khasirin.",
    meaning: "My Lord, I seek refuge in You from asking about what I have no knowledge of. Unless You forgive and have mercy on me, I will be among the losers.",
    context: "Nuh عليه السلام turns back to Allah with humility after being corrected.",
    reference: "Qur'an 11:47",
    source: "https://quran.com/11/47",
  },
  {
    id: "establish-prayer",
    title: "Make me steadfast in prayer",
    category: "family",
    arabic: "رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ",
    transliteration: "Rabbi-j'alni muqimas-salati wa min dhurriyyati rabbana wa taqabbal du'a.",
    meaning: "My Lord, make me and my descendants steadfast in prayer. Our Lord, accept my supplication.",
    context: "A dua of Ibrahim عليه السلام for consistent salah and acceptance of prayer.",
    reference: "Qur'an 14:40",
    source: "https://quran.com/14/40",
  },
  {
    id: "mercy-for-parents",
    title: "Mercy for parents",
    category: "family",
    arabic: "رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا",
    transliteration: "Rabbirhamhuma kama rabbayani saghira.",
    meaning: "My Lord, have mercy on them as they raised me when I was young.",
    context: "A Qur'anic prayer for one's parents, paired with humility and kindness toward them.",
    reference: "Qur'an 17:24",
    source: "https://quran.com/17/24",
  },
  {
    id: "mercy-and-right-guidance",
    title: "Mercy and right guidance",
    category: "guidance",
    arabic: "رَبَّنَا آتِنَا مِنْ لَدُنْكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا",
    transliteration: "Rabbana atina min ladunka rahmatan wa hayyi' lana min amrina rashada.",
    meaning: "Our Lord, grant us mercy from Yourself and guide us rightly through our situation.",
    context: "The prayer of the young believers who sought refuge in the cave.",
    reference: "Qur'an 18:10",
    source: "https://quran.com/18/10",
  },
  {
    id: "ayyub-adversity",
    title: "Mercy in adversity",
    category: "wellbeing",
    arabic: "أَنِّي مَسَّنِيَ الضُّرُّ وَأَنْتَ أَرْحَمُ الرَّاحِمِينَ",
    transliteration: "Anni massaniyad-durru wa anta arhamur-rahimin.",
    meaning: "Adversity has touched me, and You are the Most Merciful of those who show mercy.",
    context: "The supplication of Ayyub عليه السلام during prolonged hardship.",
    reference: "Qur'an 21:83",
    source: "https://quran.com/21/83",
  },
  {
    id: "blessed-landing",
    title: "A blessed place to settle",
    category: "provision",
    arabic: "رَبِّ أَنْزِلْنِي مُنْزَلًا مُبَارَكًا وَأَنْتَ خَيْرُ الْمُنْزِلِينَ",
    transliteration: "Rabbi anzilni munzalan mubarakan wa anta khayrul-munzilin.",
    meaning: "My Lord, let me land in a blessed place, for You are the best to provide a place of settlement.",
    context: "A Qur'anic prayer for a blessed arrival and place of settlement.",
    reference: "Qur'an 23:29",
    source: "https://quran.com/23/29",
  },
  {
    id: "wisdom-and-righteous-company",
    title: "Wisdom and righteous company",
    category: "knowledge",
    arabic: "رَبِّ هَبْ لِي حُكْمًا وَأَلْحِقْنِي بِالصَّالِحِينَ",
    transliteration: "Rabbi hab li hukman wa alhiqni bis-salihin.",
    meaning: "My Lord, grant me wisdom and join me with the righteous.",
    context: "Part of Ibrahim's عليه السلام prayer for sound judgment and righteous companionship.",
    reference: "Qur'an 26:83",
    source: "https://quran.com/26/83",
  },
  {
    id: "gratitude-and-good-deeds",
    title: "Gratitude and deeds You are pleased with",
    category: "wellbeing",
    arabic: "رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَى وَالِدَيَّ وَأَنْ أَعْمَلَ صَالِحًا تَرْضَاهُ وَأَدْخِلْنِي بِرَحْمَتِكَ فِي عِبَادِكَ الصَّالِحِينَ",
    transliteration: "Rabbi awzi'ni an ashkura ni'mataka allati an'amta 'alayya wa 'ala walidayya wa an a'mala salihan tardahu wa adkhilni birahmatika fi 'ibadikas-salihin.",
    meaning: "My Lord, inspire me to be grateful for Your blessings upon me and my parents, to do good that pleases You, and admit me by Your mercy among Your righteous servants.",
    context: "A prayer of Sulayman عليه السلام centred on gratitude, righteous action and Allah's mercy.",
    reference: "Qur'an 27:19",
    source: "https://quran.com/27/19",
  },
  {
    id: "rescue-from-wrongdoers",
    title: "Rescue from wrongdoing people",
    category: "protection",
    arabic: "رَبِّ نَجِّنِي مِنَ الْقَوْمِ الظَّالِمِينَ",
    transliteration: "Rabbi najjini minal-qawmiz-zalimin.",
    meaning: "My Lord, rescue me from the wrongdoing people.",
    context: "The prayer of Musa عليه السلام as he left in fear and caution.",
    reference: "Qur'an 28:21",
    source: "https://quran.com/28/21",
  },
  {
    id: "righteous-offspring-ibrahim",
    title: "Bless me with righteous offspring",
    category: "family",
    arabic: "رَبِّ هَبْ لِي مِنَ الصَّالِحِينَ",
    transliteration: "Rabbi hab li minas-salihin.",
    meaning: "My Lord, bless me with righteous offspring.",
    context: "A short prayer of Ibrahim عليه السلام asking Allah for righteous descendants.",
    reference: "Qur'an 37:100",
    source: "https://quran.com/37/100",
  },
  {
    id: "mercy-for-the-repentant",
    title: "Mercy for those who repent",
    category: "forgiveness",
    arabic: "رَبَّنَا وَسِعْتَ كُلَّ شَيْءٍ رَحْمَةً وَعِلْمًا فَاغْفِرْ لِلَّذِينَ تَابُوا وَاتَّبَعُوا سَبِيلَكَ وَقِهِمْ عَذَابَ الْجَحِيمِ",
    transliteration: "Rabbana wasi'ta kulla shay'in rahmatan wa 'ilman faghfir lilladhina tabu wattaba'u sabilaka wa qihim 'adhabal-jahim.",
    meaning: "Our Lord, Your mercy and knowledge encompass everything, so forgive those who repent and follow Your way, and protect them from the punishment of the Fire.",
    context: "The Qur'an describes the angels praying for believers who repent and follow Allah's way.",
    reference: "Qur'an 40:7",
    source: "https://quran.com/40/7",
  },
  {
    id: "clean-hearts-for-believers",
    title: "Forgive believers and cleanse our hearts",
    category: "forgiveness",
    arabic: "رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِلَّذِينَ آمَنُوا رَبَّنَا إِنَّكَ رَءُوفٌ رَحِيمٌ",
    transliteration: "Rabbana-ghfir lana wa li ikhwanina alladhina sabaquna bil-imani wa la taj'al fi qulubina ghillan lilladhina amanu rabbana innaka ra'ufur-rahim.",
    meaning: "Our Lord, forgive us and the believers who came before us, and do not place resentment in our hearts toward those who believe.",
    context: "A prayer for forgiveness, brotherhood and a heart free from resentment toward believers.",
    reference: "Qur'an 59:10",
    source: "https://quran.com/59/10",
  },
  {
    id: "forgive-and-protect-from-trial",
    title: "Forgive us and protect us from becoming a trial",
    category: "protection",
    arabic: "رَبَّنَا لَا تَجْعَلْنَا فِتْنَةً لِلَّذِينَ كَفَرُوا وَاغْفِرْ لَنَا رَبَّنَا إِنَّكَ أَنْتَ الْعَزِيزُ الْحَكِيمُ",
    transliteration: "Rabbana la taj'alna fitnatan lilladhina kafaru waghfir lana rabbana innaka antal-'Azizul-Hakim.",
    meaning: "Our Lord, do not make us a trial for those who disbelieve, and forgive us. You are the Almighty, All-Wise.",
    context: "A Qur'anic prayer for protection from being made a source of trial and for forgiveness.",
    reference: "Qur'an 60:5",
    source: "https://quran.com/60/5",
  },
  {
    id: "complete-our-light",
    title: "Complete our light and forgive us",
    category: "guidance",
    arabic: "رَبَّنَا أَتْمِمْ لَنَا نُورَنَا وَاغْفِرْ لَنَا إِنَّكَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    transliteration: "Rabbana atmim lana nurana waghfir lana innaka 'ala kulli shay'in qadir.",
    meaning: "Our Lord, perfect our light for us and forgive us. You have power over all things.",
    context: "A prayer of believers for completed light and forgiveness on the Day of Judgment.",
    reference: "Qur'an 66:8",
    source: "https://quran.com/66/8",
  },
  {
    id: "forgive-family-and-believers",
    title: "Forgive family and all believers",
    category: "forgiveness",
    arabic: "رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِمَنْ دَخَلَ بَيْتِيَ مُؤْمِنًا وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ",
    transliteration: "Rabbi-ghfir li wa liwalidayya wa liman dakhala baytiya mu'minan wa lil-mu'minina wal-mu'minat.",
    meaning: "My Lord, forgive me, my parents, those who enter my home in faith, and all believing men and women.",
    context: "Part of Nuh's عليه السلام prayer, widening the request for forgiveness to family and believers.",
    reference: "Qur'an 71:28",
    source: "https://quran.com/71/28",
  },

];

const DEFAULT_PREFERENCES: DuaPreferences = {
  favoriteIds: [],
  completedDayKeys: [],
  showTransliteration: true,
};

export function getLocalDayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDailyDuaIndex(date = new Date()): number {
  const year = date.getFullYear();
  const start = Date.UTC(year, 0, 1);
  const today = Date.UTC(year, date.getMonth(), date.getDate());
  const dayOfYear = Math.floor((today - start) / 86_400_000);
  return dayOfYear % DAILY_DUAS.length;
}

export function getDailyDua(date = new Date()): DailyDuaEntry {
  return DAILY_DUAS[getDailyDuaIndex(date)];
}

export function getAdjacentDua(currentId: string, direction: 1 | -1): DailyDuaEntry {
  const current = DAILY_DUAS.findIndex((dua) => dua.id === currentId);
  const index = current < 0 ? 0 : current;
  return DAILY_DUAS[(index + direction + DAILY_DUAS.length) % DAILY_DUAS.length];
}

export function filterDuas(entries: DailyDuaEntry[], query: string, category: DuaCategory | "all", favoriteIds: string[] = []): DailyDuaEntry[] {
  const normalized = query.trim().toLocaleLowerCase("en-GB");
  const favorites = new Set(favoriteIds);
  return entries.filter((dua) => {
    if (category !== "all" && dua.category !== category) return false;
    if (!normalized) return true;
    const haystack = `${dua.title} ${dua.meaning} ${dua.context} ${dua.reference} ${DUA_CATEGORY_LABELS[dua.category]}`.toLocaleLowerCase("en-GB");
    return haystack.includes(normalized) || (normalized === "favourite" && favorites.has(dua.id)) || (normalized === "favorite" && favorites.has(dua.id));
  });
}

export function toggleFavorite(favoriteIds: string[], duaId: string): string[] {
  const validIds = new Set(DAILY_DUAS.map((dua) => dua.id));
  const normalized = [...new Set(favoriteIds)].filter((id) => validIds.has(id));
  if (!validIds.has(duaId)) return normalized;
  return normalized.includes(duaId) ? normalized.filter((id) => id !== duaId) : [...normalized, duaId];
}

export function markDuaCompleted(completedDayKeys: string[], date = new Date()): string[] {
  const key = getLocalDayKey(date);
  return [...new Set([...completedDayKeys.filter(isDayKey), key])].sort();
}

export function isDuaCompletedToday(completedDayKeys: string[], date = new Date()): boolean {
  return completedDayKeys.includes(getLocalDayKey(date));
}

export function getDuaStreak(completedDayKeys: string[], date = new Date()): number {
  const keys = new Set(completedDayKeys.filter(isDayKey));
  const cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  let streak = 0;
  while (keys.has(getLocalDayKey(cursor)) && streak < 10_000) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function isDayKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day, 12);
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
}

export function parseDuaPreferences(raw: string | null): DuaPreferences {
  if (!raw) return { ...DEFAULT_PREFERENCES };
  try {
    const parsed = JSON.parse(raw) as Partial<DuaPreferences> | null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ...DEFAULT_PREFERENCES };
    const validIds = new Set(DAILY_DUAS.map((dua) => dua.id));
    const favoriteIds = Array.isArray(parsed.favoriteIds)
      ? [...new Set(parsed.favoriteIds.filter((id): id is string => typeof id === "string" && validIds.has(id)))].slice(0, DAILY_DUAS.length)
      : [];
    const completedDayKeys = Array.isArray(parsed.completedDayKeys)
      ? [...new Set(parsed.completedDayKeys.filter(isDayKey))].sort().slice(-400)
      : [];
    return {
      favoriteIds,
      completedDayKeys,
      showTransliteration: typeof parsed.showTransliteration === "boolean" ? parsed.showTransliteration : true,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}
