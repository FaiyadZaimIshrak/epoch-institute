// Emblems of the profiles of the other kinds, in the house style of logos-src/ (Oct 2026): a gold ring (#C9A84C, 7 px at
// radius 228.5) and a thin inner ring (the same gold at two-thirds, 2 px at 206.5) on a transparent 480 px square, with a
// sign of the culture where one is well attested (a script's letter or character, the Đông Sơn drums' central star, a
// dolmen) in #E8C97A, otherwise its initial in Crimson Pro bold. Drawn on a canvas in headless Edge (real script shaping
// and the system's fonts for CJK, Hangul and Cyrillic); writes logos-src/<name>.png, then run scripts/resize-logos.ps1.
//   node scripts/kinds/make-emblems.js [--sheet=file.png] [name …]   (no names: every row of EMBLEMS; name=glyph draws that glyph)
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');
const EMBLEMS = [
  // [profile name, glyph or a drawing, font (default Crimson Pro bold), size]
  ['Mehrgarh culture', 'M'], ['Vedic civilisation', 'V'], ['Painted Grey Ware culture', 'P'],
  ['South Indian megalithic culture', '#dolmen'], ['Sangam-age Tamilakam', '\u{11022}', 'Noto Sans Brahmi', 230],   // Tamil-Brahmi ta
  ['Jōmon culture', '縄', 'serif-cjk', 220], ['Yayoi culture', '弥', 'serif-cjk', 220], ['Yangshao culture', '仰', 'serif-cjk', 220],
  ['Liangzhu culture', '良', 'serif-cjk', 220], ['Sanxingdui culture', '三', 'serif-cjk', 220], ['Mumun culture', '무', 'Batang, "Malgun Gothic", serif', 220],
  ['Dong Son culture', '#star'], ['Ban Chiang culture', 'B'], ['Oxus civilisation', 'O'], ['Ainu', 'A'],
  ['Natufians', 'N'], ['Ubaid culture', 'U'], ['Yamnaya culture', 'Я'], ['Bell Beaker culture', 'B'], ['Thracians', 'Θ'],
  ['Sámi', 'S'], ['Igbo-Ukwu culture', 'I'], ['Kerma culture', 'K'], ['Nazca culture', 'N'], ['Hopewell culture', 'H'],
  ['Taíno', 'T'], ['Thule people', 'T'], ['Mapuche', 'M'], ['Caral–Supe civilisation', 'C'], ['Māori', 'M'],
  // A2, 3 Nov 2026: a letter of the people's own script where one is in use (the Tifinagh yaz for the Tuareg, not ⵜ, which reads as a cross; Inuktitut syllabics
  // for the Inuit), a character of the Chinese site name for the Chinese cultures (Erlitou: 里, as 二 reads as a sign), otherwise the initial
  ['San people', 'S'], ['Khoekhoe', 'K'], ['Tuareg', 'ⵣ', 'Ebrima, "Noto Sans Tifinagh", sans-serif', 220], ['Aboriginal Australians', 'A'],
  ['Kalinago', 'K'], ['Inuit', 'ᐃ', 'Gadugi, Euphemia, "Noto Sans Canadian Aboriginal", sans-serif', 220], ['Navajo', 'N'], ['Lakota people', 'L'],
  ['Clovis culture', 'C'], ['Paracas culture', 'P'], ['La Tène culture', 'L'], ['Hallstatt culture', 'H'], ['Cucuteni–Trypillia culture', 'C'],
  ['Nuragic civilisation', 'N'], ['Iberians', 'I'], ['Tocharians', 'T'], ['Longshan culture', '龍', 'serif-cjk', 220],
  ['Hongshan culture', '紅', 'serif-cjk', 220], ['Erlitou culture', '里', 'serif-cjk', 220], ['Hoabinhian', 'H'],
  // A3 and A4, 3 Nov 2026: each language a letter of its own script (Sinhala for Pali, the script of the Sri Lankan canon;
  // Glagolitic zhivete for Old Church Slavonic, as its A reads as a cross; Inscriptional Pahlavi; Gothic; Coptic shai; Ge'ez gi; Phoenician aleph), the
  // Latin-written ones a letter of their own (Æ) or the initial; religions the initial, Bon a Tibetan ba (its yungdrung
  // is a swastika, never drawn) and Chinese folk religion 神 ("spirit, god"); no sacred symbol of a living faith
  ['Pali', 'ප', 'Nirmala UI, "Iskoola Pota", sans-serif', 220], ['Old English', 'Æ'], ['Tamil', 'த', 'Nirmala UI, Latha, sans-serif', 220],
  ['Malay', 'M'], ['Armenian', 'Ա', 'Sylfaen, "Segoe UI", serif', 230], ['Mongolian', 'M'], ['Ottoman Turkish', 'O'],
  ['Middle Persian', '\u{10B6F}', '"Segoe UI Historic", sans-serif', 230], ['Old Church Slavonic', 'Ⰶ', '"Segoe UI Historic", sans-serif', 230],
  ['Gothic', '\u{10332}', '"Segoe UI Historic", sans-serif', 230], ['Guarani', 'G'], ['Georgian', 'ქ', 'Sylfaen, "Segoe UI", serif', 230],
  ['Coptic', 'Ϣ', '"Segoe UI Historic", "Segoe UI", sans-serif', 230], ["Ge'ez", 'ግ', 'Ebrima, Nyala, sans-serif', 230], ['Hawaiian', 'H'],
  ['Phoenician', '\u{10900}', '"Segoe UI Historic", sans-serif', 230],
  ['Mesopotamian religion', 'M'], ['Canaanite religion', 'C'], ['Roman religion', 'R'], ['Celtic religion', 'C'], ['Slavic paganism', 'S'],
  ['Mithraism', 'M'], ['Tengrism', 'T'], ['Bon', 'བ', '"Microsoft Himalaya", serif', 260], ['Chinese folk religion', '神', 'serif-cjk', 220],
  ['Druze faith', 'D'], ['Yazidism', 'Y'], ['Haitian Vodou', 'V'],
  // A5, 3 Nov 2026: movements take their initial, as the first fifteen do (no party, flag or regime symbol);
  // the Meiji Restoration 明 ("Meiji", the era's first character), the May Fourth Movement 五四
  ['Counter-Reformation', 'C'], ['Chartism', 'C'], ['Luddites', 'L'], ['Decembrist revolt', 'D'], ['Impressionism', 'I'],
  ['Modernism', 'M'], ['Bauhaus', 'B'], ['Solidarity', 'S'], ['Velvet Revolution', 'V'], ['Environmental movement', 'E'],
  ['Taiping Rebellion', 'T'], ['May Fourth Movement', '五四', 'serif-cjk', 170], ['Non-Aligned Movement', 'N'], ['Harlem Renaissance', 'H'],
  ['Négritude', 'N'], ['Zionism', 'Z'], ['Tanzimat', 'T'], ['Young Turks', 'Y'], ['Arab Spring', 'A'], ['Meiji Restoration', '明', 'serif-cjk', 220],
  // A6, 3 Nov 2026: ideologies take their initial (never a party's, movement's or regime's symbol: no hammer and sickle,
  // fasces, rose or crescent); Legalism 法 (fa, "law, method", the word its school was named for)
  ['Liberalism', 'L'], ['Conservatism', 'C'], ['Republicanism', 'R'], ['Nationalism', 'N'], ['Capitalism', 'C'], ['Socialism', 'S'],
  ['Communism', 'C'], ['Anarchism', 'A'], ['Social democracy', 'S'], ['Maoism', 'M'], ['Fascism', 'F'], ['Legalism', '法', 'serif-cjk', 220],
  ['Mercantilism', 'M'], ['Imperialism', 'I'], ['Kemalism', 'K'], ['Feminism', 'F'], ['Pan-Arabism', 'P'], ['Hindutva', 'H'],
  ['Islamism', 'I'], ['Peronism', 'P'],
  ["El Perú-Waka'", 'W'],   // the Maya city's own name, not the Spanish "Perú"
  // great works (Nov 2026): a letter or sign of the work's own language and name where its script is at hand (cuneiform
  // GIŠ, the first sign of Gilgamesh's name, and HA of Hammurabi's; the Iliad's first letter, Μ of Μῆνιν; the hieroglyph
  // mr, "pyramid"; 論 of Lunyu, 長 of Changcheng, 俑 "figure", 源 of Genji; Persian shin of Shahnameh and te of Taj; Arabic
  // alf, "thousand", its title's first word; Khmer a of Angkor; Javanese ba of Borobudur; Ge'ez la of Lalibela), otherwise the initial
  ['Epic of Gilgamesh', '\u{12111}', '"Segoe UI Historic", sans-serif', 230], ['Code of Hammurabi', '\u{12129}', '"Segoe UI Historic", sans-serif', 230],
  ['Iliad', 'Μ'], ['Mahabharata', 'म', 'Nirmala UI, Mangal, sans-serif', 230], ['Analects', '論', 'serif-cjk', 220],
  ['Shahnameh', 'ش', '"Segoe UI", Tahoma, sans-serif', 230], ['One Thousand and One Nights', 'ألف', '"Segoe UI", Tahoma, sans-serif', 170],
  ['The Tale of Genji', '源', 'serif-cjk', 220], ['Divine Comedy', 'D'], ['Popol Vuh', 'P'],
  ['Great Pyramid of Giza', '\u{13274}', '"Segoe UI Historic", sans-serif', 230], ['Parthenon', 'Π'], ['Great Wall of China', '長', 'serif-cjk', 220],
  ['Terracotta Army', '俑', 'serif-cjk', 220], ['Hagia Sophia', 'Σ'], ['Angkor Wat', 'អ', '"Khmer UI", "Leelawadee UI", sans-serif', 230],
  ['Borobudur', 'ꦧ', '"Javanese Text", sans-serif', 230], ['Rock-hewn churches of Lalibela', 'ላ', 'Ebrima, Nyala, sans-serif', 230],
  ['Machu Picchu', 'M'], ['Taj Mahal', 'ت', '"Segoe UI", Tahoma, sans-serif', 230],
  // great lives of whom no likeness is shown (22 Nov 2026): the name in its own script. Muhammad and Ali are never
  // depicted; Laozi and Zoroaster have no portrait of their own time.
  ['Muhammad', 'محمد', '"Segoe UI", Tahoma, sans-serif', 150], ['Ali ibn Abi Talib', 'علي', '"Segoe UI", Tahoma, sans-serif', 170],
  // battles with no picture that fits (22 Nov 2026): the place's name in Arabic, as their articles give it
  ['Battle of Badr', 'بدر', '"Segoe UI", Tahoma, sans-serif', 170], ['Battle of Ain Jalut', 'عين جالوت', '"Segoe UI", Tahoma, sans-serif', 96],
  // battles of the second wave (23 Nov 2026) whose entry picture is a map, a collage, a later engraving or shows Muhammad:
  // the place's name in Arabic for Karbala and Uhud, otherwise a letter (of the place's own script where it has one)
  ['Battle of Karbala', 'كربلاء', '"Segoe UI", Tahoma, sans-serif', 110], ['Battle of Uhud', 'أحد', '"Segoe UI", Tahoma, sans-serif', 170], ['Battle of Kursk', 'K'],
  ['Battle of Salamis', 'Σ'], ['Battle of Thermopylae', 'Θ'], ['Battle of Carrhae', 'C'],
  ['Battle of Guandu', '官', 'serif-cjk', 220], ['Battle of Jutland', 'J'], ['Battle of Magnesia', 'M'],
  ['Battle of Lake Trasimene', 'T'], ['Battle of Pydna', 'Π'], ['Battle of Raphia', 'R'],
  ['Battle of Verdun', 'V'], ['Battle of Thapsus', 'T'], ['Battle of Caporetto', 'C'],
  ['Battle of Warsaw (1920)', 'W'], ['Siege of Jerusalem (1099)', 'J'], ['Battle of Myriokephalon', 'Μ'],
  ['Battle of Alarcos', 'A'], ['Battle of Yamen', '厓', 'serif-cjk', 220],
  ['Laozi', '老子', 'serif-cjk', 150], ['Zoroaster', 'Z'],
  // sacred texts (works3, 22 Nov 2026): a word or sign of each text's own script; the Pali Canon and the Avesta have a
  // letter (Pali is written in many scripts, and no system font draws Avestan)
  ['Hebrew Bible', 'תנ״ך', '"Times New Roman", David, serif', 150], ['New Testament', 'ΚΔ', null, 170], ['Quran', 'القرآن', '"Segoe UI", Tahoma, sans-serif', 130],
  ['Rigveda', 'ऋ', 'Nirmala UI, Mangal, sans-serif', 230], ['Bhagavad Gita', 'गीता', 'Nirmala UI, Mangal, sans-serif', 150],
  ['Pali Canon', 'P'], ['Avesta', 'A'], ['Guru Granth Sahib', 'ਗ੍ਰੰਥ', 'Nirmala UI, Raavi, sans-serif', 140],
  ['Talmud', 'תלמוד', '"Times New Roman", David, serif', 130], ['Upanishads', 'उ', 'Nirmala UI, Mangal, sans-serif', 230],
  ['Lotus Sutra', '妙法', 'serif-cjk', 150], ['I Ching', '易', 'serif-cjk', 220],
  // cities, second wave (23 Nov 2026): the three whose entry picture is a map take a letter (Antioch its Greek initial)
  ['Antioch', 'Α'], ['Ctesiphon', 'C'], ['Pataliputra', 'P'],
  ['Addis Ababa', 'አ', 'Nyala, Ebrima, serif', 220],   // its entry picture is a night skyline, nearly black as a seal
  // works and lives, fourth wave (23 Nov 2026): no entry picture (Arthashastra), a map (Hadrian's Wall) or a modern statue (Chandragupta, Yaa Asantewaa)
  ['Arthashastra', 'अ', 'Nirmala UI, Mangal, sans-serif', 220], ['Chandragupta Maurya', 'च', 'Nirmala UI, Mangal, sans-serif', 220], ["Hadrian's Wall", 'H'], ['Yaa Asantewaa', 'Y'],
  // movements, third wave, and ideologies, second wave (23 Nov 2026): the initial, or a word of the movement's own script where
  // one names it (the March First Movement 三一, the Hundred Days' Reform 戊戌 "Wuxu", the New Culture Movement 新, Donghak 東學,
  // the Three Principles 三民, Mohism 墨, the Haskalah in Hebrew, Jadidism in Arabic script); never a party's, a regime's or a faith's symbol
  ['Quakers', 'Q'], ['Puritans', 'P'], ['Hussites', 'H'], ['Surrealism', 'S'], ['Prague Spring', 'P'], ['Unification of Italy', 'I'], ['Revolutions of 1848', 'R'],
  ['Underground Railroad', 'U'], ['Mau Mau rebellion', 'M'], ['March First Movement', '三一', 'serif-cjk', 170], ['Persian Constitutional Revolution', 'P'],
  ['Haskalah', 'ה', '"Times New Roman", David, serif', 230], ['Jadidism', 'ج', '"Segoe UI", Tahoma, sans-serif', 220], ['Donghak Peasant Revolution', '東學', 'serif-cjk', 170],
  ['Quit India movement', 'Q'], ['American Indian Movement', 'A'], ['Temperance movement', 'T'], ['Liberation theology', 'L'], ['Ghost Dance', 'G'],
  ["Hundred Days' Reform", '戊戌', 'serif-cjk', 170], ['Māori King movement', 'K'], ['First Great Awakening', 'G'], ['New Culture Movement', '新', 'serif-cjk', 220],
  ['Black Consciousness Movement', 'B'], ['Wahhabism', 'W'], ['Mau movement', 'M'],
  ['Marxism', 'M'], ['Nazism', 'N'], ['Marxism–Leninism', 'M'], ['Stalinism', 'S'], ['Neoliberalism', 'N'], ['Utilitarianism', 'U'], ['Libertarianism', 'L'], ['Populism', 'P'],
  ['Pacifism', 'P'], ['Trotskyism', 'T'], ['Christian democracy', 'C'], ['Secularism', 'S'], ['Social Darwinism', 'S'], ['Three Principles of the People', '三民', 'serif-cjk', 170],
  ['Syndicalism', 'S'], ["Ba'athism", 'B'], ['Pan-Slavism', 'P'], ['Pan-Islamism', 'P'], ['Mohism', '墨', 'serif-cjk', 220], ['African socialism', 'A'], ['Gandhism', 'G'],
  ['Antisemitism', 'A'], ['Manifest destiny', 'M'],
  // religions, third wave (23 Nov 2026): the initial, or a character of the faith's own name (Tenrikyo 天, Korean shamanism 무, the
  // Vedic religion a Devanagari va); never a sacred symbol of a living faith
  ['Mormonism', 'M'], ['Rastafari', 'R'], ["Jehovah's Witnesses", 'J'], ['Gnosticism', 'G'], ['Ahmadiyya', 'A'], ['Mandaeism', 'M'], ['Caodaism', 'C'], ['Candomblé', 'C'],
  ['Tenrikyo', '天', 'serif-cjk', 220], ['Samaritanism', 'S'], ['Maya religion', 'M'], ['Santería', 'S'], ['Catharism', 'C'], ['Vedic religion', 'व', 'Nirmala UI, Mangal, sans-serif', 220],
  ['Hittite religion', 'H'], ['Etruscan religion', 'E'], ['Hawaiian religion', 'H'], ['Korean shamanism', '무', 'Batang, "Malgun Gothic", serif', 220], ['Ājīvika', 'Ā'],
  ['Native American Church', 'N'], ['Spiritism', 'S'],
  // the profiles held back in the waves of 23 Nov 2026 and written from a second source (24 Nov): Juche the first syllable of
  // its own name in Hangul; letters for the two religions and for Adrianople, whose entry picture is a map
  ['Juche', '주', 'Batang, "Malgun Gothic", serif', 220], ['Inca religion', 'I'], ['Serer religion', 'S'], ['Battle of Adrianople', 'A'],
  // lives of women (2 Dec 2026) with no likeness of their own time: the name in its own script (Shajar al-Durr's entry
  // picture is two coins, Razia's a miniature of about 1800), else the initial (Sacagawea, Indira Gandhi: no free picture)
  ['Shajar al-Durr', 'شجر الدر', '"Segoe UI", Tahoma, sans-serif', 96], ['Razia Sultan', 'رضیه', '"Segoe UI", Tahoma, sans-serif', 140],
  ['Seondeok of Silla', '善德', 'serif-cjk', 170], ['Li Qingzhao', '李清照', 'serif-cjk', 120],
  ['Ahilyabai Holkar', 'अहिल्या', 'Nirmala UI, Mangal, sans-serif', 110], ['Indira Gandhi', 'I'], ['Sacagawea', 'S'],
  ['Eleanor of Aquitaine', 'E'],   // her entry picture, the Fontevraud effigy, is too small and side-on to read as a seal
  // peoples of Africa and Oceania (wave peoples1, 3 Dec 2026): the initial of the people's own name (Hawaiians: H)
  ['Yoruba people', 'Y'], ['Akan people', 'A'], ['Hausa people', 'H'], ['Zulu people', 'Z'], ['Maasai people', 'M'], ['Fula people', 'F'],
  ['Igbo people', 'I'], ['Samoans', 'S'], ['Native Hawaiians', 'H'], ['Torres Strait Islanders', 'T'],
  // History in Fiction and Art (wave fiction1, 9 Dec 2026): no film still, poster or cover may be shown, so the initial of
  // the title; a letter of the Russian title (Война и мир, Борис Годунов, Чорнобиль) or a character of the original title for
  // the works of East Asia and Tamil Nadu (水滸傳, 影武者, 英雄, 赤壁, 溥儀, 명량, பொன்னியின்). The six public-domain paintings
  // take a crop of themselves (life-emblems.ps1), Guernica, in copyright, its initial.
  // Myths and Conspiracies (wave myths1, 12 Dec 2026): a myth takes a crop of its own entry's picture, or its subject's
  // (life-emblems.ps1); a letter where none fits: the hateful forgeries and the denial of the Holocaust (never a picture of
  // the forgery's pages, of Hitler or of the camps), a fascist salute, a modern statue or keypad, a present-day city. The
  // letter is the subject's, not the claim's first word; the word itself where it is the subject (危機, 神風, Hindu numerals).
  ['Betsy Ross made the first American flag', 'B'], ['The blood libel', 'B'], ['The king of Denmark wore the yellow star', 'C'],
  ['The Chinese word for crisis means danger and opportunity', '危機', 'serif-cjk', 170], ['African civilisations were founded by Hamites', 'H'],
  ['Old maps warned Here be dragons', 'D'], ['The Hitler Diaries', 'D'], ['Holocaust denial', 'H'], ['May you live in interesting times is a Chinese curse', 'I'],
  ['Kamikaze pilots were given fuel for one way only', '神風', 'serif-cjk', 170], ['Kumari Kandam was a sunken Tamil continent', 'குமரி', 'Nirmala UI, Latha, sans-serif', 110],
  ['Lady Godiva rode naked through Coventry', 'G'], ["Mrs O'Leary's cow started the Great Chicago Fire", 'C'], ['Recorded history is a thousand years too long', 'N'],
  ['Ancient Greek and Roman statues were white', 'P'], ['Three centuries of the Middle Ages never happened', 'P'], ['Polish cavalry charged German tanks', 'K'],
  ['Others settled New Zealand before the Māori', 'M'], ['The Priory of Sion guarded a secret bloodline', 'S'], ['The Protocols of the Elders of Zion', 'P'],
  ['The War of the Worlds broadcast caused a mass panic', 'W'], ['Millions of witches were burned in the Middle Ages', 'W'], ['The Romans saluted with an outstretched arm', 'R'],
  ['The Romans sowed salt over Carthage', 'C'], ['The Chinese reached America in 1421', '1421', null, 120], ['Arabic numerals were invented by the Arabs', '१२३', 'Nirmala UI, Mangal, sans-serif', 150],
  ['Gladiator (2000 film)', 'G'], ['Braveheart', 'B'], ["Schindler's List", 'S'], ['Saving Private Ryan', 'S'], ['300 (film)', '300', null, 150],
  ['Chernobyl (2019 miniseries)', 'Ч'], ['War and Peace', 'В'], ['A Tale of Two Cities', 'T'], ['The Three Musketeers', 'M'], ['Les Misérables', 'M'],
  ['Ivanhoe', 'I'], ['Wolf Hall', 'W'], ['Macbeth', 'M'], ['Julius Caesar (play)', 'J'], ['Henry V (play)', 'H'], ['Richard III (play)', 'R'],
  ['Boris Godunov (opera)', 'Б'], ['Guernica', 'G'], ['Song of Roland', 'R'], ['Asterix', 'A'], ['Vinland Saga', 'V'], ['Nabucco', 'N'],
  ['12 Years a Slave (2013 film)', '12', null, 200], ['Lincoln (2012 film)', 'L'], ['Hamilton (musical)', 'H'], ['Pocahontas (1995 film)', 'P'], ['Apocalypto', 'A'],
  ['Killers of the Flower Moon (2023 film)', 'K'], ['The Crucible', 'C'], ['Gone with the Wind (novel)', 'G'], ['The Mission (1986 film)', 'M'],
  ['Water Margin', '水', 'serif-cjk', 220], ['The Last Emperor', '溥', 'serif-cjk', 220], ['Kagemusha', '影', 'serif-cjk', 220], ['Hero (2002 film)', '英', 'serif-cjk', 220],
  ['Red Cliff (2008 film)', '赤', 'serif-cjk', 220], ['Kingdom (manga)', 'K'], ['Shōgun (novel)', 'S'], ['The Admiral (Roaring Currents)', '명', 'Batang, "Malgun Gothic", serif', 220],
  ['Gandhi (1982 film)', 'G'], ['Jodhaa Akbar', 'J'], ['Bajirao Mastani', 'B'], ['Ponniyin Selvan', 'பொ', 'Nirmala UI, Latha, sans-serif', 150], ['Things Fall Apart', 'T'],
  ['Half of a Yellow Sun', 'H'], ['Hotel Rwanda', 'H'], ['The Battle of Algiers', 'A'], ['Zulu (1964 film)', 'Z'], ['The Woman King', 'W'], ['Lion of the Desert', 'L'],
  ['Lawrence of Arabia (film)', 'L'], ['Kingdom of Heaven (film)', 'K'], ['Diriliş Ertuğrul', 'E'], ['Persepolis (comics)', 'P'], ['The King and I', 'K'],
  ['The Killing Fields (film)', 'K'], ['Heneral Luna', 'L'], ['Gallipoli (1981 film)', 'G'], ['Rabbit-Proof Fence', 'R'],
];
const argv = process.argv.slice(2), sheet = (argv.find(a => a.startsWith('--sheet=')) || '').slice(8);
// --initial: a name not in EMBLEMS gets the monogram of its first distinctive word (the Kingdom of Kano: K), as the
// state profiles without a flag or arms have had since Oct 2026
const initial = argv.includes('--initial'), GEN = /^(kingdom|empire|of|the|sultanate|republic|duchy|county|principality|emirate|khanate|dynasty|state|city|confederation|federation|union|commonwealth|grand|holy|free|first|second|new|and|united|states|province|colony|protectorate|mandate|territory|north|south|east|west|upper|lower|great|ancient|old|later|early|northern|southern|eastern|western|el|la|de|al|colonial|mandatory|socialist|federal|oriental|islamic|hellenic)$/i;
const only = argv.filter(a => !a.startsWith('--')), rows = only.length ? only.map(n => (/^[^=]+=[^=]+$/.test(n) ? n.split('=') : null) || EMBLEMS.find(r => r[0] === n) || (initial ? [n, (n.split(/[\s(-]+/).find(w => w && !GEN.test(w)) || n)[0].toUpperCase()] : null)) : EMBLEMS;
if (rows.some(r => !r)) { console.error('unknown name among: ' + only.join(', ') + ' (pass --initial for a monogram)'); process.exit(1); }
const font64 = f => fs.readFileSync(path.join(R, 'fonts', f)).toString('base64');
const PAGE = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:'Crimson Pro';font-weight:200 900;src:url(data:font/woff2;base64,${font64('crimson-pro-normal-latin.woff2')}) format('woff2')}
@font-face{font-family:'Crimson Pro X';font-weight:200 900;src:url(data:font/woff2;base64,${font64('crimson-pro-normal-latin-ext.woff2')}) format('woff2')}
@font-face{font-family:'Noto Sans Brahmi';src:url(data:font/woff2;base64,${font64('noto-sans-brahmi.woff2')}) format('woff2')}
</style><body>`;
function launch(pw) {   // as scripts/make-posters.js: Edge 156 closes Playwright's pipe, so a debugging port when needed
  return (async () => {
    try { return await pw.chromium.launch({ channel: 'msedge' }); } catch (e) {}
    const exe = path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe');
    const port = 9400 + Math.floor(Math.random() * 500), ud = path.join(require('os').tmpdir(), 'emblems-edge-' + port);
    require('child_process').spawn(exe, ['--headless', '--no-first-run', '--disable-sync', '--remote-debugging-port=' + port, '--user-data-dir=' + ud, 'about:blank'], { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 250)); try { const b = await pw.chromium.connectOverCDP('http://127.0.0.1:' + port), close = b.close.bind(b);
      b.close = async () => { try { await (await b.newBrowserCDPSession()).send('Browser.close'); } catch (e) {} try { await close(); } catch (e) {} await new Promise(r => setTimeout(r, 500)); try { fs.rmSync(ud, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); } catch (e) {} };
      return b; } catch (e) {} }
    throw new Error('no Edge');
  })();
}
(async () => {
  // playwright-core: npm install --prefix scripts playwright-core, or a folder that has it in EPOCH_PW
  const pw = require(require.resolve('playwright-core', { paths: [path.join(R, 'scripts'), process.env.EPOCH_PW || R] }));
  const browser = await launch(pw), pg = await (browser.contexts()[0] || await browser.newContext()).newPage();
  await pg.setContent(PAGE);
  await pg.evaluate(() => document.fonts.load('700 100px "Crimson Pro"').then(() => document.fonts.load('700 100px "Crimson Pro X"')).then(() => document.fonts.load('100px "Noto Sans Brahmi"')));
  const out = await pg.evaluate(rows => {
    const G = '#E8C97A', RING = '#C9A84C';
    const draw = r => {
      const c = document.createElement('canvas'); c.width = c.height = 480; const g = c.getContext('2d');
      g.strokeStyle = RING; g.lineWidth = 7; g.beginPath(); g.arc(240, 240, 228.5, 0, 2 * Math.PI); g.stroke();
      g.globalAlpha = 0.67; g.lineWidth = 2; g.beginPath(); g.arc(240, 240, 206.5, 0, 2 * Math.PI); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = G; g.strokeStyle = G;
      if (r[1] === '#star') {   // the central star of a Đông Sơn drum's tympanum: a disc with long rays, here twelve
        const n = 12; g.beginPath();
        for (let i = 0; i < 2 * n; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? 46 : 128; g.lineTo(240 + rr * Math.cos(a), 240 + rr * Math.sin(a)); }
        g.closePath(); g.fill();
        g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(240, 240, 30, 0, 2 * Math.PI); g.fill(); g.globalCompositeOperation = 'source-over';
        g.beginPath(); g.arc(240, 240, 18, 0, 2 * Math.PI); g.fill();
        g.lineWidth = 3; g.beginPath(); g.arc(240, 240, 150, 0, 2 * Math.PI); g.stroke();
      } else if (r[1] === '#dolmen') {   // a dolmen: two uprights under a capstone, on the ground line
        g.beginPath(); g.moveTo(140, 196); g.quadraticCurveTo(240, 150, 342, 188); g.lineTo(346, 222); g.quadraticCurveTo(240, 206, 136, 228); g.closePath(); g.fill();
        g.fillRect(166, 232, 34, 86); g.fillRect(282, 228, 34, 90);
        g.fillRect(126, 322, 228, 8);
      } else {
        const fam = r[2] === 'serif-cjk' ? '"Yu Mincho", "MS Mincho", SimSun, "Noto Serif CJK JP", serif' : r[2] || '"Crimson Pro", "Crimson Pro X", Georgia, serif';
        const size = r[3] || 250; g.font = (r[2] ? '' : '700 ') + size + 'px ' + fam; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        const m = g.measureText(r[1]), h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
        const x = 240 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y = 240 + h / 2 - m.actualBoundingBoxDescent;
        g.fillText(r[1], x, y);
        // the CJK, Hangul and Brahmi faces are hairline beside the bold letters: a stroke gives them the same weight
        if (r[2]) { g.lineWidth = 9; g.lineJoin = 'round'; g.strokeText(r[1], x, y); }
      }
      return c;
    };
    const res = rows.map(r => [r[0], draw(r).toDataURL('image/png')]);
    // a contact sheet: every emblem on the dark and the light page colour, with its name
    const cols = 6, cw = 180, ch = 200, sh = document.createElement('canvas'); sh.width = cols * cw; sh.height = Math.ceil(rows.length / cols) * ch * 2;
    const s = sh.getContext('2d');
    rows.forEach((r, i) => { const c = draw(r); for (const [k, bg, fg] of [[0, '#0b0c10', '#ddd'], [1, '#f4efe4', '#333']]) {
      const x = (i % cols) * cw, y = (Math.floor(i / cols) * 2 + k) * ch; s.fillStyle = bg; s.fillRect(x, y, cw, ch); s.drawImage(c, x + 20, y + 10, 140, 140);
      s.fillStyle = fg; s.font = '13px sans-serif'; s.textAlign = 'center'; s.fillText(r[0].slice(0, 26), x + cw / 2, y + 180); } });
    return { res, sheet: sh.toDataURL('image/png') };
  }, rows);
  for (const [name, url] of out.res) fs.writeFileSync(path.join(R, 'logos-src', name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  if (sheet) fs.writeFileSync(sheet, Buffer.from(out.sheet.split(',')[1], 'base64'));
  await browser.close();
  console.log(out.res.length + ' emblems written to logos-src/' + (sheet ? '; sheet ' + sheet : ''));
})().catch(e => { console.error(e); process.exit(1); });
