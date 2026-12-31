import { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Keyboard,
  FileText,
  Database,
  Volume2,
  CheckCircle2,
  Circle,
  ChevronRight,
  ChevronLeft,
  Sun,
  Moon,
  ArrowRight,
  Eye,
  EyeOff,
  LogOut,
  User,
} from 'lucide-react';
import { supabase } from './lib/supabase';


// ============================================================================
// 1. HELPER: KONVERSI ROMAJI -> HIRAGANA (Ringan tanpa library eksternal)
// ============================================================================
const ROMAJI_MAP = {
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', sha: 'しゃ', shu: 'しゅ', sho: 'しょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ', mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
  rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ', gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ', bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
  pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
  sa: 'さ', si: 'し', su: 'す', se: 'せ', so: 'そ',
  ta: 'た', ti: 'ち', tu: 'つ', te: 'て', to: 'と',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', hu: 'ふ', he: 'へ', ho: 'ほ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
  wa: 'わ', wo: 'を', nn: 'ん',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  za: 'ざ', zi: 'じ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
};

function romajiToHiragana(input) {
  let text = input.toLowerCase();
  let result = '';
  let i = 0;
  while (i < text.length) {
    // Double consonant (sokuon)
    if (
      i + 1 < text.length &&
      text[i] === text[i + 1] &&
      'kstcpbdgzj'.includes(text[i])
    ) {
      result += 'っ';
      i += 1;
      continue;
    }
    // Check 3, 2, 1 char chunks
    const s3 = text.slice(i, i + 3);
    const s2 = text.slice(i, i + 2);
    const s1 = text.slice(i, i + 1);

    if (ROMAJI_MAP[s3]) {
      result += ROMAJI_MAP[s3];
      i += 3;
    } else if (ROMAJI_MAP[s2]) {
      result += ROMAJI_MAP[s2];
      i += 2;
    } else if (s1 === 'n' && i + 1 < text.length && !'aiueoyn'.includes(text[i + 1])) {
      result += 'ん';
      i += 1;
    } else if (ROMAJI_MAP[s1]) {
      result += ROMAJI_MAP[s1];
      i += 1;
    } else {
      result += text[i];
      i += 1;
    }
  }
  return result;
}

// ============================================================================
// 2. HELPER: WEB SPEECH API (AUDIO JA-JP)
// ============================================================================
function speakJapanese(text, rate = 1.0, onError) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onError) onError('Browser Anda tidak mendukung Web Speech API.');
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const jaVoice = voices.find((v) => v.lang.startsWith('ja'));
    if (jaVoice) utterance.voice = jaVoice;
    window.speechSynthesis.speak(utterance);
  } catch {
    if (onError) onError('Gagal memutar audio pelafalan.');
  }
}

function AudioButton({ text, rate = 1.0, compact = false, darkMode = true }) {
  const label = compact ? (rate < 1 ? '0.75x' : '🔊') : `${rate.toFixed(rate < 1 ? 2 : 1)}x`;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speakJapanese(text, rate);
      }}
      title={`Putar audio (${rate}x)`}
      className={`inline-flex items-center gap-1 rounded-lg border text-xs font-medium transition active:scale-95 ${
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2.5 py-1'
      } ${
        darkMode
          ? 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:border-indigo-500/50'
          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:border-indigo-400'
      }`}
    >
      <Volume2 className={compact ? 'w-3 h-3 text-indigo-400' : 'w-3.5 h-3.5 text-indigo-400'} />
      <span>{label}</span>
    </button>
  );
}

// ============================================================================
// 3. SEED DATA: ROADMAP, STUDY ITEMS & BANK SOAL JLPT N4
// ============================================================================
const CONJUGATION_LABELS = {
  masu: 'Bentuk Masu (Sopan)',
  te: 'Bentuk Te (Sambung)',
  nai: 'Bentuk Nai (Negatif)',
  ta: 'Bentuk Ta (Lampau)',
  kanou: 'Bentuk Kanou (Bisa)',
  ukemi: 'Bentuk Ukemi (Pasif)',
  shieki: 'Bentuk Shieki (Kausatif)',
};

const QUIZ_PACKS = [
  { id: 'p1', title: 'Paket 1', description: 'Simulasi JLPT N4 dasar mencakup membaca kanji, tata bahasa, susun kalimat ★, dan dokkai.' },
  { id: 'p2', title: 'Paket 2', description: 'Simulasi tambahan fokus pada kosakata kerja & pola kalimat persiapan.' },
];

const QUIZ_SECTIONS = [
  { id: 'kanji_reading', label: 'Membaca Kanji', desc: 'Pilih cara baca hiragana yang tepat untuk kanji.' },
  { id: 'grammar_cloze', label: 'Tata Bahasa', desc: 'Lengkapi kalimat dengan partikel atau pola N4.' },
  { id: 'sentence_star', label: 'Susun Kalimat (★)', desc: 'Urutkan kata untuk menemukan posisi bintang.' },
  { id: 'dokkai', label: 'Dokkai (Bacaan)', desc: 'Baca teks pendek lalu jawab pertanyaan.' },
];

const ROADMAP_MODULES = [
  {
    id: 'm1',
    phase: 1,
    phaseTitle: 'Fase 1: Fondasi N5 Inti',
    title: 'Kata Kerja Dasar & Bentuk Te / Nai / Ta',
    description: 'Memahami 3 kelompok kata kerja Jepang dan pola konjugasi inti sebelum masuk ke N4.',
    guide: {
      summary: 'Semua kata kerja Jepang terbagi menjadi 3 kelompok. Mengenali kelompoknya dari bentuk kamus adalah kunci agar konjugasi terasa otomatis.',
      groups: [
        { name: 'Kelompok 1 (Godan)', rule: 'Berakhiran vokal -u (-う, -く, -ぐ, -す, -つ, -ぬ, -ぶ, -む, atau sebagian -る).', example: '書く (かく) • 飲む (のむ) • 話す (はなす)' },
        { name: 'Kelompok 2 (Ichidan)', rule: 'Berakhiran -iru atau -eru. Cukup buang る di akhir kata lalu tambahkan akhiran baru.', example: '食べる (たべる) • 見る (みる)' },
        { name: 'Kelompok 3 (Irregular)', rule: 'Hanya ada 2 kata kerja tidak beraturan yang wajib dihafal langsung.', example: 'する (melakukan) • 来る (くる - datang)' },
      ],
      table: [
        { form: 'Bentuk Masu (Sopan)', g1: 'Ubah -u → -i + ます', g2: 'Buang る + ます', g3: 'します / きます' },
        { form: 'Bentuk Te (Sambung)', g1: 'うつる→って, むぶぬ→んで, く→いて, す→して', g2: 'Buang る + て', g3: 'して / きて' },
        { form: 'Bentuk Nai (Negatif)', g1: 'Ubah -u → -a + ない (う→わない)', g2: 'Buang る + ない', g3: 'しない / こない' },
      ],
    },
  },
  {
    id: 'm2',
    phase: 1,
    phaseTitle: 'Fase 1: Fondasi N5 Inti',
    title: 'Kanji & Kosakata Dasar N5',
    description: 'Kanji aksi harian, sekolah, waktu, dan tempat lengkap dengan Kunyomi & Onyomi.',
    guide: {
      summary: 'Satu kanji bisa memiliki lebih dari satu cara baca tergantung posisi dan katanya. Kuncinya adalah membedakan Kunyomi (bacaan asli Jepang) dan Onyomi (bacaan serapan Tiongkok).',
      groups: [
        {
          name: 'Kunyomi (訓読み)',
          rule: 'Bacaan asli Jepang. Biasanya dipakai saat kanji berdiri sendiri atau diikuti hiragana (okurigana).',
          example: '山 (やま - gunung) • 見る (みる - melihat)',
        },
        {
          name: 'Onyomi (音読み)',
          rule: 'Bacaan serapan Tiongkok. Biasanya dipakai saat kanji digabung dengan kanji lain (jukugo).',
          example: '富士山 (ふじさん) • 見学 (けんがく)',
        },
        {
          name: 'Perubahan Bunyi (Rendaku)',
          rule: 'Pada kata majemuk tertentu, bunyi awal Onyomi/Kunyomi bisa berubah menjadi lebih lembut (mis. s → z, k → g).',
          example: '火山 (かざん - gunung berapi: さん → ざん)',
        },
      ],
      table: [],
    },
  },
  {
    id: 'm4',
    phase: 2,
    phaseTitle: 'Fase 2: Materi Utama N4',
    title: 'Tata Bahasa (Bunpou) Inti N4',
    description: 'Membandingkan pola kalimat yang mirip agar tidak tertukar saat ujian.',
  },
  {
    id: 'm5',
    phase: 2,
    phaseTitle: 'Fase 2: Materi Utama N4',
    title: 'Kanji & Kosakata Tematik N4',
    description: 'Kanji kerja, rencana, uang, dan transaksi penting level N4.',
  },
  {
    id: 'm6',
    phase: 3,
    phaseTitle: 'Fase 3: Penguatan & Simulasi N4',
    title: 'Latihan Soal Asli & Dokkai',
    description: 'Membiasakan diri dengan format bintang (★) dan teks bacaan pendek N4.',
  },
];

const STUDY_ITEMS = [
  // --- KANJI (N5 & N4 dengan radikal terstruktur, Kunyomi/Onyomi & kategori) ---
  {
    id: 'k0', moduleId: 'm2', type: 'kanji', level: 'N5', category: 'Tempat & Alam',
    primary: '山', reading: 'やま', meaning: 'Gunung',
    encoding: {
      kunyomi: ['やま'],
      onyomi: ['サン', 'ザン'],
      radicalList: [
        { char: '山', jp: 'やま', meaning: 'Tiga puncak gunung' },
      ],
      mnemonic: 'Piktograf sederhana dari tiga puncak gunung yang menjulang.',
      compounds: [
        { word: '山', reading: 'やま', meaning: 'gunung', type: 'Kun' },
        { word: '富士山', reading: 'ふじさん', meaning: 'Gunung Fuji', type: 'On' },
        { word: '火山', reading: 'かざん', meaning: 'gunung berapi', type: 'On (rendaku)' },
      ],
    },
  },
  {
    id: 'k1', moduleId: 'm2', type: 'kanji', level: 'N5', category: 'Aksi & Harian',
    primary: '休', reading: 'やす', meaning: 'Istirahat / Libur',
    encoding: {
      kunyomi: ['やす.む', 'やす.まる'],
      onyomi: ['キュウ'],
      radicalList: [
        { char: '亻', jp: 'にんべん', meaning: 'Orang' },
        { char: '木', jp: 'き', meaning: 'Pohon' },
      ],
      mnemonic: 'Seseorang (亻) yang sedang bersandar di bawah pohon (木) untuk beristirahat.',
      compounds: [
        { word: '休む', reading: 'やすむ', meaning: 'istirahat', type: 'Kun' },
        { word: '休日', reading: 'きゅうじつ', meaning: 'hari libur', type: 'On' },
        { word: '夏休み', reading: 'なつやすみ', meaning: 'libur musim panas', type: 'Kun' },
      ],
    },
  },
  {
    id: 'k2', moduleId: 'm2', type: 'kanji', level: 'N5', category: 'Aksi & Harian',
    primary: '見', reading: 'み', meaning: 'Melihat',
    encoding: {
      kunyomi: ['み.る', 'み.える', 'み.せる'],
      onyomi: ['ケン'],
      radicalList: [
        { char: '目', jp: 'め', meaning: 'Mata' },
        { char: '儿', jp: 'ひとあし', meaning: 'Kaki manusia' },
      ],
      mnemonic: 'Sebuah mata besar (目) yang berjalan dengan kaki (儿) untuk melihat sekeliling.',
      compounds: [
        { word: '見る', reading: 'みる', meaning: 'melihat', type: 'Kun' },
        { word: '見学', reading: 'けんがく', meaning: 'studi banding', type: 'On' },
        { word: '意見', reading: 'いけん', meaning: 'pendapat', type: 'On' },
      ],
    },
  },
  {
    id: 'k3', moduleId: 'm2', type: 'kanji', level: 'N5', category: 'Sekolah & Belajar',
    primary: '読', reading: 'よ', meaning: 'Membaca',
    encoding: {
      kunyomi: ['よ.む'],
      onyomi: ['ドク', 'トク'],
      radicalList: [
        { char: '言', jp: 'ごんべん', meaning: 'Kata / Bicara' },
        { char: '売', jp: 'う', meaning: 'Menjual' },
      ],
      mnemonic: 'Menyampaikan kata-kata (言) seperti yang dijual (売) dalam buku.',
      compounds: [
        { word: '読む', reading: 'よむ', meaning: 'membaca', type: 'Kun' },
        { word: '読書', reading: 'どくしょ', meaning: 'membaca buku', type: 'On' },
      ],
    },
  },
  {
    id: 'k4', moduleId: 'm2', type: 'kanji', level: 'N5', category: 'Sekolah & Belajar',
    primary: '聞', reading: 'き', meaning: 'Mendengar / Bertanya',
    encoding: {
      kunyomi: ['き.く', 'き.こえる'],
      onyomi: ['ブン', 'モン'],
      radicalList: [
        { char: '門', jp: 'もん', meaning: 'Gerbang' },
        { char: '耳', jp: 'みみ', meaning: 'Telinga' },
      ],
      mnemonic: 'Menempelkan telinga (耳) di gerbang (門) untuk mendengar.',
      compounds: [
        { word: '聞く', reading: 'きく', meaning: 'mendengar', type: 'Kun' },
        { word: '新聞', reading: 'しんぶん', meaning: 'koran', type: 'On' },
      ],
    },
  },
  {
    id: 'k5', moduleId: 'm2', type: 'kanji', level: 'N5', category: 'Aksi & Harian',
    primary: '食', reading: 'た', meaning: 'Makan',
    encoding: {
      kunyomi: ['た.べる', 'く.う'],
      onyomi: ['ショク'],
      radicalList: [
        { char: '人', jp: 'ひと', meaning: 'Atap / Orang' },
        { char: '良', jp: 'よい', meaning: 'Baik / Enak' },
      ],
      mnemonic: 'Makanan baik (良) yang dinikmati orang di bawah atap (人).',
      compounds: [
        { word: '食べる', reading: 'たべる', meaning: 'makan', type: 'Kun' },
        { word: '食事', reading: 'しょくじ', meaning: 'hidangan', type: 'On' },
        { word: '食堂', reading: 'しょくどう', meaning: 'kantin', type: 'On' },
      ],
    },
  },
  {
    id: 'k6', moduleId: 'm5', type: 'kanji', level: 'N4', category: 'Kerja & Rencana',
    primary: '働', reading: 'はたら', meaning: 'Bekerja',
    encoding: {
      kunyomi: ['はたら.く'],
      onyomi: ['ドウ'],
      radicalList: [
        { char: '亻', jp: 'にんべん', meaning: 'Orang' },
        { char: '動', jp: 'うご', meaning: 'Bergerak' },
      ],
      mnemonic: 'Orang (亻) yang terus bergerak (動) berarti sedang bekerja.',
      compounds: [
        { word: '働く', reading: 'はたらく', meaning: 'bekerja', type: 'Kun' },
        { word: '労働', reading: 'ろうどう', meaning: 'tenaga kerja', type: 'On' },
      ],
    },
  },
  {
    id: 'k7', moduleId: 'm5', type: 'kanji', level: 'N4', category: 'Uang & Transaksi',
    primary: '借', reading: 'か', meaning: 'Meminjam',
    encoding: {
      kunyomi: ['か.りる'],
      onyomi: ['シャク'],
      radicalList: [
        { char: '亻', jp: 'にんべん', meaning: 'Orang' },
        { char: '昔', jp: 'むかし', meaning: 'Dahulu' },
      ],
      mnemonic: 'Orang (亻) yang mengembalikan barang yang dipinjam sejak dahulu (昔).',
      compounds: [
        { word: '借りる', reading: 'かりる', meaning: 'meminjam', type: 'Kun' },
        { word: '借金', reading: 'しゃっきん', meaning: 'hutang', type: 'On' },
      ],
    },
  },
  {
    id: 'g2', moduleId: 'm4', type: 'grammar', level: 'N4',
    primary: '〜ておく', reading: 'ておく', meaning: 'Melakukan sesuatu sebagai persiapan',
    encoding: {
      note: 'Menunjukkan tindakan yang sengaja diselesaikan lebih dulu untuk kebutuhan di masa depan.',
      comparison: [
        { pattern: '〜ておく', nuance: 'Fokus pada persiapan (mis: membeli tiket sebelum berangkat).' },
        { pattern: '〜てある', nuance: 'Fokus pada keadaan hasil yang masih terlihat sekarang.' },
      ],
    },
  },
];

const JLPT_QUESTIONS = [
  // --- PAKET 1 ---
  {
    id: 'q1',
    packId: 'p1',
    level: 'N4',
    section: 'kanji_reading',
    label: 'Membaca Kanji',
    question: 'あした ともだちと えいがを 見ます。',
    target: '見ます',
    options: ['みます', 'ききます', 'よみます', 'かきます'],
    answer: 'みます',
    explanation: '見 adalah kanji untuk melihat (見る → 見ます / みます).',
  },
  {
    id: 'q1b',
    packId: 'p1',
    level: 'N4',
    section: 'kanji_reading',
    label: 'Membaca Kanji',
    question: 'としょかんで にほんごの 本を 借ります。',
    target: '借ります',
    options: ['かります', 'かえします', 'かします', 'よみます'],
    answer: 'かります',
    explanation: '借 adalah kanji untuk meminjam (借りる → 借ります / かります).',
  },
  {
    id: 'q2',
    packId: 'p1',
    level: 'N4',
    section: 'grammar_cloze',
    label: 'Tata Bahasa',
    question: '雨が ふっている (  )、さんぽに いきません。',
    questionFurigana: (
      <>
        <ruby>雨<rt className="text-[10px] text-indigo-400">あめ</rt></ruby>が ふっている (  )、さんぽに いきません。
      </>
    ),
    options: ['ので', 'のに', 'ても', 'なら'],
    answer: 'ので',
    explanation: 'Menyatakan alasan objektif secara sopan: karena sedang turun hujan, tidak pergi jalan-jalan.',
  },
  {
    id: 'q3',
    packId: 'p1',
    level: 'N4',
    section: 'sentence_star',
    label: 'Susun Kalimat (★)',
    question: 'りょこうの まえに、＿＿＿ ＿＿＿ ★ ＿＿＿ きます。',
    tokens: ['ホテルを', 'お', 'よやくして', 'い'],
    options: ['ホテルを', 'よやくして', 'お', 'い'],
    answer: 'お',
    explanation: 'Susunan yang benar: ホテルを (1) よやくして (2) お (★) きます (4) → 〜ておく (memesan terlebih dahulu sebagai persiapan).',
  },
  {
    id: 'q4',
    packId: 'p1',
    level: 'N4',
    section: 'dokkai',
    label: 'Dokkai (Bacaan)',
    passage: '昨日 図書館へ 行きました。日本語の 本を 借りて、読みました。とても おもしろかったです。',
    passageFurigana: (
      <>
        <ruby>昨日<rt className="text-[10px] text-indigo-400">きのう</rt></ruby>{' '}
        <ruby>図書館<rt className="text-[10px] text-indigo-400">としょかん</rt></ruby>へ{' '}
        <ruby>行<rt className="text-[10px] text-indigo-400">い</rt></ruby>きました。
        <ruby>日本語<rt className="text-[10px] text-indigo-400">にほんご</rt></ruby>の{' '}
        <ruby>本<rt className="text-[10px] text-indigo-400">ほん</rt></ruby>を{' '}
        <ruby>借<rt className="text-[10px] text-indigo-400">か</rt></ruby>りて、
        <ruby>読<rt className="text-[10px] text-indigo-400">よ</rt></ruby>みました。とても おもしろかったです。
      </>
    ),
    question: 'きのう どこへ いきましたか。',
    options: ['としょかん', 'えき', 'がっこう', 'びょういん'],
    answer: 'としょかん',
    explanation: 'Kalimat pertama menyatakan dengan jelas: 昨日 図書館へ 行きました (Kemarin saya pergi ke perpustakaan).',
  },
  // --- PAKET 2 ---
  {
    id: 'q5',
    packId: 'p2',
    level: 'N4',
    section: 'kanji_reading',
    label: 'Membaca Kanji',
    question: '毎日 かいしゃで 働きます。',
    target: '働きます',
    options: ['はたらきます', 'やすみます', 'あるきます', 'はしります'],
    answer: 'はたらきます',
    explanation: '働 adalah kanji untuk bekerja (働く → 働きます / はたらきます).',
  },
  {
    id: 'q6',
    packId: 'p2',
    level: 'N4',
    section: 'grammar_cloze',
    label: 'Tata Bahasa',
    question: 'しけんの まえに、かんじを おぼえて (  ) ほうが いいです。',
    options: ['おいた', 'ある', 'いる', 'みた'],
    answer: 'おいた',
    explanation: '〜ておいた (dari 〜ておく) menunjukkan persiapan yang sudah dilakukan sebelumnya.',
  },
];

// ============================================================================
// 4. MAIN COMPONENT: APP
// ============================================================================
export default function App() {
  const [activeTab, setActiveTab] = useState('roadmap');
  const [darkMode, setDarkMode] = useState(true);

  // Live Data dari Supabase (fallback ke data lokal jika DB kosong / offline)
  const [modules, setModules] = useState(ROADMAP_MODULES);
  const [studyItems, setStudyItems] = useState(STUDY_ITEMS);
  const [questions, setQuestions] = useState(JLPT_QUESTIONS);

  // Roadmap & Module Detail state
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [moduleSubTab, setModuleSubTab] = useState('guide');
  const [verbGroupFilter, setVerbGroupFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [activeDetailItemId, setActiveDetailItemId] = useState(null);

  // Active Recall state
  const [recallIdx, setRecallIdx] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [recallResult, setRecallResult] = useState(null);
  const [autoPlayAudio, setAutoPlayAudio] = useState(true);

  // Quiz state
  const [quizMode, setQuizMode] = useState(null);
  const [selectedQuizPackId, setSelectedQuizPackId] = useState(null);
  const [selectedQuizSection, setSelectedQuizSection] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [showFurigana, setShowFurigana] = useState(false);

  // Progress State (disimpan di localStorage & disinkronkan ke Supabase)
  const [user, setUser] = useState(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState('login'); // login | register
  const [authMsg, setAuthMsg] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [progressMap, setProgressMap] = useState(() => {
    try {
      const saved = localStorage.getItem('jlpt_n4_progress_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Cek sesi Supabase Auth saat aplikasi dimuat
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Muat materi terbaru dari Supabase (roadmap_modules, study_items, jlpt_questions)
  useEffect(() => {
    async function loadCurriculum() {
      const [modRes, itemRes, qRes] = await Promise.all([
        supabase.from('roadmap_modules').select('*').order('order_index', { ascending: true }),
        supabase.from('study_items').select('*'),
        supabase.from('jlpt_questions').select('*'),
      ]);

      if (!modRes.error && modRes.data?.length > 0) {
        const phaseTitles = {
          1: 'Fase 1: Fondasi N5 Inti',
          2: 'Fase 2: Materi Utama N4',
          3: 'Fase 3: Penguatan & Simulasi N4',
        };
        const mappedMods = modRes.data.map((m) => {
          const fallbackGuide =
            m.title.includes('Kata Kerja')
              ? ROADMAP_MODULES.find((r) => r.id === 'm1')?.guide
              : m.title.includes('Kanji & Kosakata Dasar')
              ? ROADMAP_MODULES.find((r) => r.id === 'm2')?.guide
              : undefined;
          return {
            id: m.id,
            phase: m.phase,
            phaseTitle: phaseTitles[m.phase] || `Fase ${m.phase}`,
            title: m.title,
            description: m.description,
            guide: fallbackGuide,
          };
        });
        setModules(mappedMods);
      }

      if (!itemRes.error && itemRes.data?.length > 0) {
        const mappedItems = itemRes.data.map((it) => {
          const enc = it.encoding_notes || {};
          return {
            id: it.id,
            moduleId: it.module_id,
            type: it.item_type,
            level: it.jlpt_level,
            category: enc.category,
            verbGroup: it.verb_group,
            primary: it.primary_text,
            reading: it.reading,
            meaning: it.meaning_id,
            encoding: enc,
            conjugations: enc.conjugations,
          };
        });
        setStudyItems(mappedItems);
      }

      if (!qRes.error && qRes.data?.length > 0) {
        const labelMap = {
          kanji_reading: 'Membaca Kanji',
          grammar_cloze: 'Tata Bahasa',
          sentence_star: 'Susun Kalimat (★)',
          dokkai: 'Dokkai (Bacaan)',
        };
        const mappedQs = qRes.data.map((q, idx) => ({
          id: q.id,
          packId: idx % 2 === 0 ? 'p1' : 'p2',
          level: q.jlpt_level,
          section: q.section,
          label: labelMap[q.section] || q.section,
          passage: q.passage_text,
          question: q.question_text,
          options: Array.isArray(q.options) ? q.options : [],
          answer: q.correct_answer,
          explanation: q.explanation_id,
        }));
        setQuestions(mappedQs);
      }
    }
    loadCurriculum();
  }, []);

  // Muat progres dari Supabase saat user login
  useEffect(() => {
    if (!user) return;
    async function loadUserProgress() {
      const { data, error } = await supabase
        .from('user_item_progress')
        .select('*')
        .eq('user_id', user.id);
      if (!error && data && data.length > 0) {
        const mapped = {};
        data.forEach((row) => {
          mapped[row.item_id] = {
            encoded: row.encoding_completed,
            interval: row.srs_interval_days,
            reps: row.srs_repetitions,
            nextReview: new Date(row.next_review_at).getTime(),
          };
        });
        setProgressMap((prev) => ({ ...prev, ...mapped }));
      }
    }
    loadUserProgress();
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem('jlpt_n4_progress_v1', JSON.stringify(progressMap));
    } catch {
      // ignore storage errors
    }
  }, [progressMap]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMsg('');
    try {
      if (authMode === 'register') {
        const { error } = await supabase.auth.signUp({ email: authEmail, password: authPassword });
        if (error) throw error;
        setAuthMsg('Akun berhasil dibuat! Cek email Anda atau langsung masuk.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
        setAuthMsg('');
      }
    } catch (err) {
      setAuthMsg(err.message || 'Terjadi kesalahan autentikasi.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

  const markEncoded = async (itemId) => {
    const nowMs = new Date().getTime();
    const nextState = {
      ...(progressMap[itemId] || {}),
      encoded: true,
      nextReview: nowMs,
      interval: progressMap[itemId]?.interval || 1,
    };
    setProgressMap((prev) => ({ ...prev, [itemId]: nextState }));

    if (user && isUuid(itemId)) {
      await supabase.from('user_item_progress').upsert({
        user_id: user.id,
        item_id: itemId,
        encoding_completed: true,
        srs_interval_days: nextState.interval,
        next_review_at: new Date(nextState.nextReview).toISOString(),
        last_reviewed_at: new Date(nowMs).toISOString(),
      }, { onConflict: 'user_id,item_id' });
    }
  };

  const unmarkEncoded = async (itemId) => {
    const nextState = {
      ...(progressMap[itemId] || {}),
      encoded: false,
    };
    setProgressMap((prev) => ({ ...prev, [itemId]: nextState }));

    if (user && isUuid(itemId)) {
      await supabase.from('user_item_progress').upsert({
        user_id: user.id,
        item_id: itemId,
        encoding_completed: false,
        last_reviewed_at: new Date().toISOString(),
      }, { onConflict: 'user_id,item_id' });
    }
  };

  const rateSrs = async (itemId, quality) => {
    // quality: 1 (Lagi) | 2 (Sulit) | 3 (Lumayan) | 4 (Mudah)
    const nowMs = new Date().getTime();
    const current = progressMap[itemId] || { interval: 1, reps: 0 };
    const nextInterval = quality === 1 ? 1 : quality === 2 ? Math.max(1, Math.round(current.interval * 1.2)) : quality === 3 ? Math.max(2, current.interval * 2) : Math.max(4, current.interval * 3);
    const nextReps = (current.reps || 0) + 1;
    const nextReview = nowMs + nextInterval * 86400000;

    setProgressMap((prev) => ({
      ...prev,
      [itemId]: {
        ...current,
        encoded: true,
        interval: nextInterval,
        reps: nextReps,
        nextReview,
      },
    }));

    if (user && isUuid(itemId)) {
      await supabase.from('user_item_progress').upsert({
        user_id: user.id,
        item_id: itemId,
        encoding_completed: true,
        srs_interval_days: nextInterval,
        srs_repetitions: nextReps,
        next_review_at: new Date(nextReview).toISOString(),
        last_reviewed_at: new Date(nowMs).toISOString(),
      }, { onConflict: 'user_id,item_id' });
    }

    setRecallResult(null);
    setUserInput('');
    setRecallIdx((prev) => (prev + 1) % studyItems.length);
  };

  const recallItem = studyItems[recallIdx] || studyItems[0];
  const convertedInput = useMemo(() => romajiToHiragana(userInput), [userInput]);

  const handleCheckRecall = (e) => {
    e.preventDefault();
    if (!userInput.trim()) return;
    const isCorrect =
      convertedInput.trim() === recallItem.reading.trim() ||
      userInput.trim() === recallItem.reading.trim();
    setRecallResult(isCorrect ? 'correct' : 'wrong');
    if (autoPlayAudio) {
      speakJapanese(recallItem.reading || recallItem.primary, 1.0);
    }
  };

  // Theme tokens
  const bgPage = darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const bgCard = darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200';
  const bgSub = darkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-100 border-slate-200';
  const textMuted = darkMode ? 'text-slate-400' : 'text-slate-500';

  const selectedModule = modules.find((m) => m.id === selectedModuleId);
  const encodedCount = Object.values(progressMap).filter((p) => p?.encoded).length;

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors ${bgPage}`}>
      {/* TOP HEADER */}
      <header className={`sticky top-0 z-20 border-b backdrop-blur-md ${darkMode ? 'bg-slate-950/85 border-slate-800' : 'bg-white/85 border-slate-200'}`}>
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
              N4
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">JLPT N4 Studio</h1>
              <p className={`text-[11px] ${textMuted}`}>Self-Paced • {encodedCount}/{studyItems.length} Encoded</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className={`p-2 rounded-lg border transition ${bgSub}`}
            title="Ganti tema"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-5 pb-24 md:pb-8">
        {/* ================= TAB 1: ROADMAP & ENCODING ================= */}
        {activeTab === 'roadmap' && !selectedModule && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold">Roadmap N5 → N4</h2>
              <p className={`text-xs mt-1 ${textMuted}`}>
                Pilih modul sesuai ritme Anda. Pelajari pola di tahap Encoding sebelum berlatih mengetik.
              </p>
            </div>

            {[1, 2, 3].map((phase) => {
              const phaseModules = modules.filter((m) => m.phase === phase);
              return (
                <section key={phase} className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    {phaseModules[0]?.phaseTitle}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {phaseModules.map((mod) => {
                      const modItems = studyItems.filter((i) => i.moduleId === mod.id);
                      const modDone = modItems.filter((i) => progressMap[i.id]?.encoded).length;
                      const isQuizMod = mod.title.includes('Latihan Soal') || mod.id === 'm6';
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => {
                            if (isQuizMod) {
                              setActiveTab('quiz');
                              return;
                            }
                            setSelectedModuleId(mod.id);
                            setModuleSubTab(mod.guide ? 'guide' : 'items');
                            setVerbGroupFilter('all');
                            setCategoryFilter('all');
                            setActiveDetailItemId(null);
                          }}
                          className={`text-left p-4 rounded-xl border transition hover:border-indigo-500/60 flex items-center justify-between gap-3 ${bgCard}`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm">{mod.title}</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${bgSub}`}>
                                {isQuizMod ? `${questions.length} Soal` : `${modDone}/${modItems.length} Selesai`}
                              </span>
                            </div>
                            <p className={`text-xs ${textMuted}`}>{mod.description}</p>
                          </div>
                          <ArrowRight className="w-4 h-4 shrink-0 text-indigo-400" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* ================= MODULE DETAIL (ENCODING VIEW) ================= */}
        {activeTab === 'roadmap' && selectedModule && (() => {
          const rawModItems = studyItems.filter((i) => i.moduleId === selectedModuleId);
          const isVerbModule = rawModItems.length > 0 && rawModItems.every((i) => i.type === 'verb');
          const availableCategories = Array.from(
            new Set(rawModItems.map((i) => i.category).filter(Boolean))
          );
          const hasCategories = !isVerbModule && availableCategories.length > 0;

          const sortedItems = isVerbModule
            ? [...rawModItems].sort((a, b) => (a.verbGroup || 99) - (b.verbGroup || 99))
            : hasCategories
            ? [...rawModItems].sort((a, b) => (a.category || '').localeCompare(b.category || ''))
            : rawModItems;

          const visibleItems =
            isVerbModule && verbGroupFilter !== 'all'
              ? sortedItems.filter((i) => String(i.verbGroup) === verbGroupFilter)
              : hasCategories && categoryFilter !== 'all'
              ? sortedItems.filter((i) => i.category === categoryFilter)
              : sortedItems;

          const activeItem =
            visibleItems.find((i) => i.id === activeDetailItemId) || visibleItems[0] || null;

          return (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setSelectedModuleId(null)}
                className={`inline-flex items-center gap-1 text-xs font-medium hover:text-indigo-400 ${textMuted}`}
              >
                <ChevronLeft className="w-4 h-4" /> Kembali ke Roadmap
              </button>

              <div>
                <h2 className="text-lg font-bold">{selectedModule.title}</h2>
                <p className={`text-xs mt-1 ${textMuted}`}>{selectedModule.description}</p>
              </div>

              {/* Sub-tab: Konsep Inti vs Daftar Kata */}
              {selectedModule.guide && (
                <div className={`inline-flex p-1 rounded-xl border ${bgSub}`}>
                  <button
                    type="button"
                    onClick={() => setModuleSubTab('guide')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      moduleSubTab === 'guide' ? 'bg-indigo-600 text-white' : textMuted
                    }`}
                  >
                    1. Konsep Inti
                  </button>
                  <button
                    type="button"
                    onClick={() => setModuleSubTab('items')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      moduleSubTab === 'items' ? 'bg-indigo-600 text-white' : textMuted
                    }`}
                  >
                    2. Daftar Kata ({rawModItems.length})
                  </button>
                </div>
              )}

              {/* VIEW: KONSEP INTI */}
              {selectedModule.guide && moduleSubTab === 'guide' && (
                <div className={`p-5 rounded-xl border space-y-5 ${bgCard}`}>
                  <p className="text-sm leading-relaxed">{selectedModule.guide.summary}</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {selectedModule.guide.groups.map((g, idx) => (
                      <div key={idx} className={`p-3.5 rounded-xl border space-y-1.5 ${bgSub}`}>
                        <h4 className="font-bold text-xs text-indigo-400">{g.name}</h4>
                        <p className="text-xs leading-relaxed">{g.rule}</p>
                        <p className={`text-[11px] font-medium pt-1 ${textMuted}`}>{g.example}</p>
                      </div>
                    ))}
                  </div>

                  {selectedModule.guide.table?.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-300'}`}>
                            <th className="py-2 pr-3 text-left text-indigo-400">Bentuk</th>
                            <th className="py-2 px-2 text-left">Kel. 1 (Godan)</th>
                            <th className="py-2 px-2 text-left">Kel. 2 (Ichidan)</th>
                            <th className="py-2 pl-2 text-left">Kel. 3 (Irregular)</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                          {selectedModule.guide.table.map((row, idx) => (
                            <tr key={idx}>
                              <td className="py-2.5 pr-3 font-semibold">{row.form}</td>
                              <td className="py-2.5 px-2">{row.g1}</td>
                              <td className="py-2.5 px-2">{row.g2}</td>
                              <td className="py-2.5 pl-2">{row.g3}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setModuleSubTab('items')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
                  >
                    Lanjut ke Daftar Kata <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* VIEW: DAFTAR KATA (RESPONSIVE MASTER-DETAIL) */}
              {(!selectedModule.guide || moduleSubTab === 'items') && (
                <div className="space-y-4">
                  {/* Filter Kelompok Kata Kerja */}
                  {isVerbModule && (
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'all', label: 'Semua' },
                        { id: '1', label: 'Kelompok 1 (Godan)' },
                        { id: '2', label: 'Kelompok 2 (Ichidan)' },
                        { id: '3', label: 'Kelompok 3 (Irregular)' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setVerbGroupFilter(f.id);
                            setActiveDetailItemId(null);
                          }}
                          className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                            verbGroupFilter === f.id
                              ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40 font-semibold'
                              : `${bgCard} ${textMuted}`
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Filter Kategori Kanji & Kosakata */}
                  {hasCategories && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter('all');
                          setActiveDetailItemId(null);
                        }}
                        className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                          categoryFilter === 'all'
                            ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40 font-semibold'
                            : `${bgCard} ${textMuted}`
                        }`}
                      >
                        Semua
                      </button>
                      {availableCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setCategoryFilter(cat);
                            setActiveDetailItemId(null);
                          }}
                          className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                            categoryFilter === cat
                              ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40 font-semibold'
                              : `${bgCard} ${textMuted}`
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Responsive Master-Detail: Horizontal chips (Mobile) / 2-Column (Desktop) */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    {/* Daftar Item */}
                    <div className="md:col-span-4 flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0">
                      {visibleItems.map((item) => {
                        const isActive = activeItem?.id === item.id;
                        const isDone = progressMap[item.id]?.encoded;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveDetailItemId(item.id)}
                            className={`shrink-0 md:shrink w-auto md:w-full text-left px-3.5 py-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                              isActive
                                ? 'bg-indigo-600 text-white border-indigo-500'
                                : `${bgCard} hover:border-indigo-500/50`
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-sm truncate">{item.primary}</div>
                              <div className={`text-[11px] truncate ${isActive ? 'text-indigo-100' : textMuted}`}>
                                {isVerbModule
                                  ? `Kel. ${item.verbGroup} • ${item.meaning}`
                                  : item.category
                                  ? `${item.category} • ${item.meaning}`
                                  : item.meaning}
                              </div>
                            </div>
                            <span className="shrink-0">
                              {isDone ? (
                                <CheckCircle2 className={`w-4 h-4 ${isActive ? 'text-emerald-200' : 'text-emerald-400'}`} />
                              ) : (
                                <ChevronRight className={`w-4 h-4 hidden md:block ${isActive ? 'text-indigo-200' : textMuted}`} />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Panel Detail Item */}
                    <div className="md:col-span-8">
                      {activeItem && (
                        <div className={`p-5 rounded-xl border space-y-4 ${bgCard}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-3xl font-bold">{activeItem.primary}</span>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${bgSub}`}>
                                  {activeItem.level} • {activeItem.category || (activeItem.verbGroup ? `Kelompok ${activeItem.verbGroup}` : activeItem.type.toUpperCase())}
                                </span>
                                <AudioButton text={activeItem.reading || activeItem.primary} rate={1.0} darkMode={darkMode} />
                                <AudioButton text={activeItem.reading || activeItem.primary} rate={0.75} darkMode={darkMode} />
                              </div>
                              <p className={`text-sm ${textMuted}`}>
                                {activeItem.reading} — {activeItem.meaning}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs shrink-0">
                              {progressMap[activeItem.id]?.encoded ? (
                                <><CheckCircle2 className="w-4 h-4 text-emerald-400" /> <span className="text-emerald-400">Selesai</span></>
                              ) : (
                                <><Circle className={`w-4 h-4 ${textMuted}`} /> <span className={textMuted}>Belum</span></>
                              )}
                            </span>
                          </div>

                        {/* Radical Cards & Kunyomi/Onyomi (Khusus Kanji) */}
                        {activeItem.encoding?.radicalList && (
                          <div className="space-y-4">
                            {(activeItem.encoding.kunyomi?.length > 0 || activeItem.encoding.onyomi?.length > 0) && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div className={`p-3 rounded-xl border space-y-1.5 ${bgSub}`}>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                                      Kunyomi (訓読み)
                                    </span>
                                    <span className={`text-[10px] ${textMuted}`}>Berdiri sendiri</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(activeItem.encoding.kunyomi || []).map((r, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => speakJapanese(r.replace(/\./g, ''), 1.0)}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition hover:border-emerald-500/50 ${bgCard}`}
                                      >
                                        <span>{r}</span>
                                        <Volume2 className="w-3 h-3 text-emerald-400" />
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className={`p-3 rounded-xl border space-y-1.5 ${bgSub}`}>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                                      Onyomi (音読み)
                                    </span>
                                    <span className={`text-[10px] ${textMuted}`}>Gabungan kata</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(activeItem.encoding.onyomi || []).map((r, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => speakJapanese(r, 1.0)}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition hover:border-amber-500/50 ${bgCard}`}
                                      >
                                        <span>{r}</span>
                                        <Volume2 className="w-3 h-3 text-amber-400" />
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="space-y-2">
                              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                                Radikal / Komponen Kanji
                              </h4>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                {activeItem.encoding.radicalList.map((rad, idx) => (
                                  <div key={idx} className={`p-3 rounded-xl border flex flex-col items-center text-center gap-1 ${bgSub}`}>
                                    <span className="text-2xl font-bold">{rad.char}</span>
                                    <span className="text-xs font-medium text-indigo-400">{rad.jp}</span>
                                    <span className={`text-[11px] ${textMuted}`}>{rad.meaning}</span>
                                    <div className="pt-1">
                                      <AudioButton text={rad.jp} rate={1.0} compact darkMode={darkMode} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {activeItem.encoding.mnemonic && (
                              <p className={`text-xs leading-relaxed p-3 rounded-lg border ${bgSub}`}>
                                {activeItem.encoding.mnemonic}
                              </p>
                            )}

                            {activeItem.encoding.compounds && (
                              <div className="space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                                  Contoh Cara Baca dalam Kata
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {activeItem.encoding.compounds.map((c, idx) => {
                                    const isObj = typeof c === 'object' && c !== null;
                                    if (!isObj) {
                                      return (
                                        <span key={idx} className={`text-xs px-2.5 py-1 rounded-lg border ${bgSub}`}>
                                          {c}
                                        </span>
                                      );
                                    }
                                    const isKun = c.type?.startsWith('Kun');
                                    return (
                                      <div key={idx} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${bgSub}`}>
                                        <div className="space-y-0.5 min-w-0">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="font-bold text-sm">{c.word}</span>
                                            <span
                                              className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                                isKun
                                                  ? 'bg-emerald-500/15 text-emerald-400'
                                                  : 'bg-amber-500/15 text-amber-400'
                                              }`}
                                            >
                                              {c.type}
                                            </span>
                                          </div>
                                          <p className={`text-[11px] truncate ${textMuted}`}>
                                            {c.reading} — {c.meaning}
                                          </p>
                                        </div>
                                        <AudioButton text={c.word} rate={1.0} compact darkMode={darkMode} />
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Encoding Note (Vocab / Grammar / Verb) */}
                        {activeItem.encoding?.note && (
                          <div className={`p-3.5 rounded-xl border text-xs leading-relaxed ${bgSub}`}>
                            {activeItem.encoding.note}
                          </div>
                        )}

                        {/* Grammar Comparison Table */}
                        {activeItem.encoding?.comparison && (
                          <div className="space-y-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                              Perbandingan Pola
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {activeItem.encoding.comparison.map((comp, idx) => (
                                <div key={idx} className={`p-3 rounded-xl border space-y-1 ${bgSub}`}>
                                  <div className="font-bold text-sm text-indigo-400">{comp.pattern}</div>
                                  <p className="text-xs leading-relaxed">{comp.nuance}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Verb Conjugation Cards + Examples */}
                        {activeItem.conjugations && (
                          <div className="space-y-2.5">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                              Perubahan & Contoh Kalimat
                            </h4>
                            <div className="space-y-2">
                              {Object.entries(activeItem.conjugations).map(([key, data]) => (
                                <div key={key} className={`p-3 rounded-xl border space-y-2 ${bgSub}`}>
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-xs font-semibold text-indigo-400">
                                      {CONJUGATION_LABELS[key] || key}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-sm">{data.form}</span>
                                      <AudioButton text={data.form} rate={1.0} compact darkMode={darkMode} />
                                    </div>
                                  </div>
                                  <div className={`pt-2 border-t flex items-start justify-between gap-2 ${darkMode ? 'border-slate-700/80' : 'border-slate-200'}`}>
                                    <div className="space-y-0.5">
                                      <p className="text-xs font-medium">{data.jp}</p>
                                      <p className={`text-[11px] ${textMuted}`}>{data.id}</p>
                                    </div>
                                    <AudioButton text={data.jp} rate={1.0} compact darkMode={darkMode} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            progressMap[activeItem.id]?.encoded
                              ? unmarkEncoded(activeItem.id)
                              : markEncoded(activeItem.id)
                          }
                          title={
                            progressMap[activeItem.id]?.encoded
                              ? 'Klik untuk membatalkan / mengeluarkan dari antrean review'
                              : 'Masukkan ke antrean review'
                          }
                          className={`w-full sm:w-auto px-4 py-2 rounded-lg text-xs font-semibold transition ${
                            progressMap[activeItem.id]?.encoded
                              ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/40 hover:bg-rose-500/15 hover:text-rose-400 hover:border-rose-500/40'
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                          }`}
                        >
                          {progressMap[activeItem.id]?.encoded
                            ? 'Sudah Masuk Antrean Review ✓ (Klik untuk Undo)'
                            : 'Paham & Masuk Antrean Review'}
                        </button>
                      </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ================= TAB 2: LATIHAN KETIK (ACTIVE RECALL + SRS) ================= */}
        {activeTab === 'recall' && (
          <div className="max-w-xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Latihan Ketik (Active Recall)</h2>
                <p className={`text-xs ${textMuted}`}>
                  Ketik Romaji — otomatis diubah menjadi Hiragana.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAutoPlayAudio((a) => !a)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                  autoPlayAudio
                    ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40'
                    : `${bgCard} ${textMuted}`
                }`}
              >
                Auto-play: {autoPlayAudio ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className={`p-6 rounded-2xl border space-y-5 ${bgCard}`}>
              <div className="text-center space-y-2">
                <span className={`text-[11px] px-2.5 py-0.5 rounded-full border ${bgSub}`}>
                  {recallItem.level} • {recallItem.type.toUpperCase()} ({recallIdx + 1}/{studyItems.length})
                </span>
                <div className="text-5xl font-bold py-2">{recallItem.primary}</div>
                <p className={`text-sm ${textMuted}`}>{recallItem.meaning}</p>
              </div>

              <form onSubmit={handleCheckRecall} className="space-y-3">
                <div className="space-y-1">
                  <input
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    disabled={recallResult !== null}
                    placeholder="Ketik cara baca (mis: yasumu / kaku)..."
                    className={`w-full px-4 py-3 rounded-xl border text-center text-base outline-none focus:border-indigo-500 ${
                      darkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                  {userInput && (
                    <div className="text-center text-xs text-indigo-400">
                      Preview Hiragana: <span className="font-bold text-sm">{convertedInput}</span>
                    </div>
                  )}
                </div>

                {recallResult === null ? (
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition"
                  >
                    Periksa Jawaban
                  </button>
                ) : (
                  <div className="space-y-4 pt-2">
                    <div
                      className={`p-4 rounded-xl border text-center space-y-2 ${
                        recallResult === 'correct'
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                          : 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                      }`}
                    >
                      <div className="font-bold text-sm">
                        {recallResult === 'correct' ? 'Benar!' : 'Belum Tepat'}
                      </div>
                      <div className={darkMode ? 'text-slate-100' : 'text-slate-900'}>
                        Jawaban: <span className="font-bold text-lg">{recallItem.reading}</span>
                      </div>
                      <div className="flex justify-center gap-2">
                        <AudioButton text={recallItem.reading} rate={1.0} darkMode={darkMode} />
                        <AudioButton text={recallItem.reading} rate={0.75} darkMode={darkMode} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className={`text-center text-xs ${textMuted}`}>Nilai seberapa mudah mengingat:</p>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { q: 1, label: 'Lagi', cls: 'border-rose-500/40 text-rose-400 hover:bg-rose-500/10' },
                          { q: 2, label: 'Sulit', cls: 'border-amber-500/40 text-amber-400 hover:bg-amber-500/10' },
                          { q: 3, label: 'Lumayan', cls: 'border-indigo-500/40 text-indigo-400 hover:bg-indigo-500/10' },
                          { q: 4, label: 'Mudah', cls: 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10' },
                        ].map((btn) => (
                          <button
                            key={btn.q}
                            type="button"
                            onClick={() => rateSrs(recallItem.id, btn.q)}
                            className={`py-2 rounded-lg border text-xs font-semibold transition ${btn.cls}`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        )}

        {/* ================= TAB 3: BANK SOAL JLPT N4 ================= */}
        {activeTab === 'quiz' && (() => {
          const activePack = QUIZ_PACKS.find((p) => p.id === selectedQuizPackId);
          const activeSection = QUIZ_SECTIONS.find((s) => s.id === selectedQuizSection);

          const filteredQuestions = questions.filter((q) => {
            if (quizMode === 'tryout') {
              if (selectedQuizPackId && q.packId !== selectedQuizPackId) return false;
              if (selectedQuizSection && q.section !== selectedQuizSection) return false;
              return true;
            }
            if (quizMode === 'category') {
              if (selectedQuizSection && q.section !== selectedQuizSection) return false;
              return true;
            }
            return false;
          });

          const isShowingQuestions =
            (quizMode === 'tryout' && selectedQuizPackId && selectedQuizSection) ||
            (quizMode === 'category' && selectedQuizSection);

          const resetQuizRoute = () => {
            setQuizMode(null);
            setSelectedQuizPackId(null);
            setSelectedQuizSection(null);
          };

          return (
            <div className="space-y-4">
              {/* Header & Breadcrumb */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={resetQuizRoute}
                      className={`hover:text-indigo-400 transition ${!quizMode ? 'text-indigo-400 font-semibold' : textMuted}`}
                    >
                      Latihan Soal
                    </button>
                    {quizMode && (
                      <>
                        <ChevronRight className={`w-3.5 h-3.5 ${textMuted}`} />
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedQuizPackId(null);
                            setSelectedQuizSection(null);
                          }}
                          className={`hover:text-indigo-400 transition ${
                            !selectedQuizPackId && !selectedQuizSection ? 'text-indigo-400 font-semibold' : textMuted
                          }`}
                        >
                          {quizMode === 'tryout' ? 'Try Out' : 'Latihan per Kategori'}
                        </button>
                      </>
                    )}
                    {quizMode === 'tryout' && activePack && (
                      <>
                        <ChevronRight className={`w-3.5 h-3.5 ${textMuted}`} />
                        <button
                          type="button"
                          onClick={() => setSelectedQuizSection(null)}
                          className={`hover:text-indigo-400 transition ${
                            !selectedQuizSection ? 'text-indigo-400 font-semibold' : textMuted
                          }`}
                        >
                          {activePack.title}
                        </button>
                      </>
                    )}
                    {activeSection && (
                      <>
                        <ChevronRight className={`w-3.5 h-3.5 ${textMuted}`} />
                        <span className="text-indigo-400 font-semibold">{activeSection.label}</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-lg font-bold">
                    {isShowingQuestions
                      ? activeSection?.label
                      : quizMode === 'tryout' && activePack
                      ? `Try Out • ${activePack.title}`
                      : quizMode === 'tryout'
                      ? 'Pilih Paket Try Out'
                      : quizMode === 'category'
                      ? 'Pilih Kategori Latihan'
                      : 'Latihan Soal Gaya JLPT N4'}
                  </h2>
                </div>

                {isShowingQuestions && (
                  <button
                    type="button"
                    onClick={() => setShowFurigana((f) => !f)}
                    className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition ${bgCard}`}
                  >
                    {showFurigana ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showFurigana ? 'Sembunyikan Furigana' : 'Tampilkan Furigana'}
                  </button>
                )}
              </div>

              {/* LEVEL 0: PILIH MODE (TRY OUT vs LATIHAN PER KATEGORI) */}
              {!quizMode && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setQuizMode('tryout');
                      setSelectedQuizPackId(null);
                      setSelectedQuizSection(null);
                    }}
                    className={`text-left p-5 rounded-xl border transition hover:border-indigo-500/60 space-y-2 ${bgCard}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-base text-indigo-400">Try Out (Simulasi Ujian)</span>
                      <ArrowRight className="w-4 h-4 text-indigo-400" />
                    </div>
                    <p className={`text-xs leading-relaxed ${textMuted}`}>
                      Format seperti ujian N4 sesungguhnya. Dibagi per Paket (Paket 1, Paket 2), lalu di dalamnya terbagi per bagian soal.
                    </p>
                    <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border ${bgSub}`}>
                      {QUIZ_PACKS.length} Paket Tersedia
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setQuizMode('category');
                      setSelectedQuizPackId(null);
                      setSelectedQuizSection(null);
                    }}
                    className={`text-left p-5 rounded-xl border transition hover:border-indigo-500/60 space-y-2 ${bgCard}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-base text-indigo-400">Latihan per Kategori</span>
                      <ArrowRight className="w-4 h-4 text-indigo-400" />
                    </div>
                    <p className={`text-xs leading-relaxed ${textMuted}`}>
                      Fokus melatih satu jenis kemampuan secara terpisah (Membaca Kanji, Tata Bahasa, Susun Kalimat ★, atau Dokkai).
                    </p>
                    <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border ${bgSub}`}>
                      {QUIZ_SECTIONS.length} Kategori
                    </span>
                  </button>
                </div>
              )}

              {/* LEVEL 1 (TRY OUT): PILIH PAKET */}
              {quizMode === 'tryout' && !selectedQuizPackId && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {QUIZ_PACKS.map((pack) => {
                    const packQuestions = questions.filter((q) => q.packId === pack.id);
                    const answeredCount = packQuestions.filter((q) => quizAnswers[q.id]).length;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => setSelectedQuizPackId(pack.id)}
                        className={`text-left p-5 rounded-xl border transition hover:border-indigo-500/60 flex items-center justify-between gap-3 ${bgCard}`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm">{pack.title}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${bgSub}`}>
                              {answeredCount}/{packQuestions.length} Dijawab
                            </span>
                          </div>
                          <p className={`text-xs ${textMuted}`}>{pack.description}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 shrink-0 text-indigo-400" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* LEVEL 2 (TRY OUT DALAM PAKET) / LEVEL 1 (LATIHAN PER KATEGORI): PILIH KATEGORI */}
              {((quizMode === 'tryout' && selectedQuizPackId && !selectedQuizSection) ||
                (quizMode === 'category' && !selectedQuizSection)) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {QUIZ_SECTIONS.map((sec) => {
                    const secQuestions = questions.filter((q) =>
                      quizMode === 'tryout'
                        ? q.packId === selectedQuizPackId && q.section === sec.id
                        : q.section === sec.id
                    );
                    if (secQuestions.length === 0) return null;
                    const answeredCount = secQuestions.filter((q) => quizAnswers[q.id]).length;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setSelectedQuizSection(sec.id)}
                        className={`text-left p-4 rounded-xl border transition hover:border-indigo-500/60 flex items-center justify-between gap-3 ${bgCard}`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm">{sec.label}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${bgSub}`}>
                              {answeredCount}/{secQuestions.length} Soal
                            </span>
                          </div>
                          <p className={`text-xs ${textMuted}`}>{sec.desc}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 shrink-0 text-indigo-400" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* LEVEL 3: DAFTAR SOAL */}
              {isShowingQuestions && (
                <div className="space-y-4">
                  {filteredQuestions.map((q, idx) => {
                    const picked = quizAnswers[q.id];
                    const isCorrect = picked === q.answer;
                    return (
                      <div key={q.id} className={`p-5 rounded-xl border space-y-3 ${bgCard}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-indigo-400">
                            Soal {idx + 1} • {q.label}
                          </span>
                          <AudioButton text={q.passage || q.question} rate={1.0} compact darkMode={darkMode} />
                        </div>

                        {q.passage && (
                          <div className={`p-3.5 rounded-xl border text-sm leading-loose ${bgSub}`}>
                            {showFurigana && q.passageFurigana ? q.passageFurigana : q.passage}
                          </div>
                        )}

                        <p className="text-sm font-medium leading-loose">
                          {showFurigana && q.questionFurigana ? q.questionFurigana : q.question}
                        </p>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {q.options.map((opt) => {
                            const selected = picked === opt;
                            const style = picked
                              ? opt === q.answer
                                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                                : selected
                                ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                                : `${bgSub} opacity-60`
                              : `${bgSub} hover:border-indigo-500/50`;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                                className={`px-3 py-2 rounded-lg border text-xs font-medium transition ${style}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {picked && (
                          <div className={`p-3 rounded-lg border text-xs leading-relaxed ${bgSub}`}>
                            <span className={`font-bold ${isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {isCorrect ? 'Benar! ' : 'Kurang tepat. '}
                            </span>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* ================= TAB 4: DATABASE / PROGRES ================= */}
        {activeTab === 'db' && (() => {
          const encodedItems = studyItems.filter((item) => progressMap[item.id]?.encoded);
          return (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold">Progres & Penyimpanan Lokal</h2>
                <p className={`text-xs ${textMuted}`}>
                  Di pratinjau ini progres tersimpan di localStorage. Untuk sinkronisasi permanen antar perangkat, hubungkan ke tabel Supabase menggunakan file <code>schema.sql</code>.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Total Materi', val: studyItems.length },
                  { label: 'Sudah Encoded', val: encodedCount },
                  { label: 'Soal Dikerjakan', val: Object.keys(quizAnswers).length },
                  { label: 'Target Ujian', val: 'Juli 2027' },
                ].map((stat, idx) => (
                  <div key={idx} className={`p-4 rounded-xl border space-y-1 ${bgCard}`}>
                    <p className={`text-[11px] ${textMuted}`}>{stat.label}</p>
                    <p className="text-xl font-bold text-indigo-400">{stat.val}</p>
                  </div>
                ))}
              </div>

              {/* DAFTAR ANTREAN REVIEW */}
              <div className={`p-5 rounded-xl border space-y-3 ${bgCard}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold">Antrean Review ({encodedItems.length})</h3>
                    <p className={`text-xs ${textMuted}`}>
                      Daftar kanji, kata kerja, dan tata bahasa yang sudah Anda tandai paham.
                    </p>
                  </div>
                </div>

                {encodedItems.length === 0 ? (
                  <p className={`text-xs p-3 rounded-lg border ${bgSub} ${textMuted}`}>
                    Belum ada materi di antrean review. Buka tab <strong>Roadmap</strong> lalu klik &ldquo;Paham &amp; Masuk Antrean Review&rdquo;.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                    {encodedItems.map((item) => {
                      const info = progressMap[item.id] || {};
                      return (
                        <div
                          key={item.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${bgSub}`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-sm">{item.primary}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded border ${bgCard} ${textMuted}`}>
                                {item.level} • {item.type.toUpperCase()}
                              </span>
                            </div>
                            <p className={`text-[11px] truncate ${textMuted}`}>
                              {item.reading} — {item.meaning}
                            </p>
                            {info.interval ? (
                              <p className="text-[10px] text-indigo-400 mt-0.5">
                                Interval SRS: {info.interval} hari
                              </p>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const idx = studyItems.findIndex((s) => s.id === item.id);
                                if (idx >= 0) {
                                  setRecallIdx(idx);
                                  setRecallResult(null);
                                  setUserInput('');
                                  setActiveTab('recall');
                                }
                              }}
                              className="px-2 py-1 rounded-lg bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white text-[11px] font-semibold transition"
                            >
                              Latih
                            </button>
                            <button
                              type="button"
                              onClick={() => unmarkEncoded(item.id)}
                              title="Keluarkan dari antrean review"
                              className="px-2 py-1 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500/15 text-[11px] font-semibold transition"
                            >
                              Undo
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${bgCard}`}>
                {user ? (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{user.email}</p>
                        <p className="text-[11px] text-emerald-400">Sinkronisasi Cloud Aktif</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Keluar
                    </button>
                  </>
                ) : (
                  <form onSubmit={handleAuthSubmit} className="w-full space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <h3 className="text-sm font-bold">
                          {authMode === 'login' ? 'Masuk Akun Cloud' : 'Daftar Akun Baru'}
                        </h3>
                        <p className={`text-xs ${textMuted}`}>
                          Simpan progres &amp; antrean review Anda secara permanen di Supabase.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
                          setAuthMsg('');
                        }}
                        className={`text-xs hover:text-indigo-400 transition ${textMuted}`}
                      >
                        {authMode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="email"
                        required
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="Email aktif"
                        className={`px-3 py-2 rounded-lg border text-xs outline-none focus:border-indigo-500 ${
                          darkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                        }`}
                      />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="Password (min. 6)"
                        className={`px-3 py-2 rounded-lg border text-xs outline-none focus:border-indigo-500 ${
                          darkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold transition"
                      >
                        {authLoading
                          ? 'Memproses...'
                          : authMode === 'login'
                          ? 'Masuk'
                          : 'Daftar Akun'}
                      </button>
                    </div>
                    {authMsg && <p className="text-xs text-amber-400">{authMsg}</p>}
                  </form>
                )}
              </div>
            </div>
          );
        })()}

        {/* BOTTOM NAVIGATION (MOBILE-FIRST) */}
      </main>

      {/* BOTTOM NAVIGATION (MOBILE-FIRST) */}
      <nav className={`fixed bottom-0 inset-x-0 z-20 border-t backdrop-blur-md ${darkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-white/90 border-slate-200'}`}>
        <div className="max-w-5xl mx-auto px-2 h-16 grid grid-cols-4 gap-1">
          {[
            { id: 'roadmap', label: 'Roadmap', Icon: BookOpen },
            { id: 'recall', label: 'Recall', Icon: Keyboard },
            { id: 'quiz', label: 'Latihan N4', Icon: FileText },
            { id: 'db', label: 'Progres', Icon: Database },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id !== 'roadmap') setSelectedModuleId(null);
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition ${
                  active ? 'text-indigo-400' : textMuted
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}