import { GoogleGenAI, Type } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL_NAME = 'gemini-4-hydrogen';

export async function generateCpDraft(params: {
  subjectName: string;
  jenjang: string;
  fase: string;
  elemen: string;
}): Promise<{ cpText: string; elemenSuggested: string }> {
  const ai = getAiClient();
  const prompt = `Susun draf Capaian Pembelajaran (CP) resmi bernuansa Kurikulum Madrasah Kemenag RI (terintegrasi Kurikulum Berbasis Cinta / KBC - Kepdirjen Pendis No. 6077 Tahun 2025) dalam Bahasa Indonesia baku.
Mata Pelajaran: ${params.subjectName}
Jenjang: ${params.jenjang}
Fase: ${params.fase}
Elemen (jika kosong, sarankan elemen yang tepat): ${params.elemen || '(sarankan elemen utama)'}

Jika mata pelajaran adalah PAI atau Bahasa Arab, sertakan referensi kosakata/istilah Arab yang relevan berharakat lengkap.
Berikan jawaban terstruktur JSON.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Anda adalah pakar kurikulum madrasah Kementerian Agama RI yang menyusun perangkat ajar sesuai Panduan KBC (Kepdirjen Pendis No. 6077 Tahun 2025).',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          elemenSuggested: { type: Type.STRING },
          cpText: { type: Type.STRING },
        },
        required: ['elemenSuggested', 'cpText'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    elemenSuggested: parsed.elemenSuggested || params.elemen || 'Pemahaman Konsep',
    cpText: parsed.cpText || '',
  };
}

export async function suggestProtaItems(params: {
  subjectName: string;
  jenjang: string;
  fase: string;
  kelas: string;
  totalTargetJp: number;
  sem1TargetJp: number;
  sem2TargetJp: number;
  cpTexts: string[];
  pancaCintaNames: string[];
  dplNames: string[];
}) {
  const ai = getAiClient();
  const prompt = `Susun daftar Program Tahunan (Prota) untuk 1 tahun ajaran (Semester 1 dan Semester 2).
Mata Pelajaran: ${params.subjectName}
Jenjang/Fase/Kelas: ${params.jenjang} / ${params.fase} / ${params.kelas}
Target Total JP Tahun Ini: ${params.totalTargetJp} JP (Semester 1 sekitar ${params.sem1TargetJp} JP, Semester 2 sekitar ${params.sem2TargetJp} JP).
Pastikan jumlah kolom 'jp' seluruh item TEPAT atau SANGAT MENDEKATI ${params.totalTargetJp} JP!
Capaian Pembelajaran acuan:
${params.cpTexts.join('\n') || 'Gunakan lingkup materi standar madrasah untuk mapel dan kelas tersebut.'}

Topik Panca Cinta tersedia: ${params.pancaCintaNames.join(', ')}
8 Dimensi Profil Lulusan (DPL) tersedia: ${params.dplNames.join(', ')}

Buat 6–10 Bab/Lingkup Materi terbagi ke Semester 1 dan Semester 2. Setiap item memilih 1-2 Topik Panca Cinta dan 2-3 DPL yang paling relevan.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Anda adalah penyusun perangkat ajar Madrasah Kemenag RI berbasis Kurikulum Berbasis Cinta (KBC). Balas hanya JSON valid sesuai skema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            semester: { type: Type.INTEGER },
            bab: { type: Type.STRING },
            tujuanPembelajaran: { type: Type.STRING },
            jp: { type: Type.INTEGER },
            pancaCinta: { type: Type.ARRAY, items: { type: Type.STRING } },
            dpl: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['semester', 'bab', 'tujuanPembelajaran', 'jp', 'pancaCinta', 'dpl'],
        },
      },
    },
  });

  return JSON.parse((response.text ?? '[]').trim());
}

export async function generateAtpRows(params: {
  subjectName: string;
  jenjang: string;
  fase: string;
  kelas: string;
  cpItems: { elemen: string; cpText: string }[];
  protaSummary: string;
  pancaCintaContext: string;
  dplList: string[];
}) {
  const ai = getAiClient();
  const prompt = `Susun tabel Alur Tujuan Pembelajaran (ATP) sekaligus kolom Silabus berbasis Kurikulum Berbasis Cinta (KBC) dan Deep Learning.
Mata Pelajaran: ${params.subjectName}
Jenjang/Fase/Kelas: ${params.jenjang} / ${params.fase} / ${params.kelas}
Capaian Pembelajaran:
${params.cpItems.map((c, i) => `${i + 1}. Elemen [${c.elemen}]: ${c.cpText}`).join('\n') || 'Sesuaikan dengan standar CP Kemenag.'}

Ringkasan Prota:
${params.protaSummary || 'Belum ada Prota tertaut, susun 5-6 alur TP berurutan untuk 1 tahun.'}

Referensi Panca Cinta & Materi Insersi:
${params.pancaCintaContext}

8 Dimensi Profil Lulusan (pilih 2-3 per baris): ${params.dplList.join(', ')}

Jika mapel adalah PAI atau Bahasa Arab, sisipkan contoh teks/istilah Arab berharakat yang benar. Pastikan setiap baris memiliki 1-2 topik Panca Cinta + materiInsersi konkret.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Anda adalah ahli kurikulum madrasah Kemenag RI (Panduan KBC Kepdirjen Pendis No. 6077 Tahun 2025). Hasilkan 5-8 baris ATP urut dari kompetensi dasar ke lanjutan.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            fase: { type: Type.STRING },
            elemen: { type: Type.STRING },
            cp: { type: Type.STRING },
            tp: { type: Type.STRING },
            alurUrut: { type: Type.INTEGER },
            materiPokok: { type: Type.STRING },
            alokasiWaktu: { type: Type.STRING },
            dpl: { type: Type.ARRAY, items: { type: Type.STRING } },
            pancaCinta: { type: Type.ARRAY, items: { type: Type.STRING } },
            materiInsersi: { type: Type.STRING },
            asesmen: { type: Type.STRING },
            silabusKegiatan: { type: Type.STRING },
            silabusSumber: { type: Type.STRING },
          },
          required: [
            'fase', 'elemen', 'cp', 'tp', 'alurUrut', 'materiPokok',
            'alokasiWaktu', 'dpl', 'pancaCinta', 'materiInsersi',
            'asesmen', 'silabusKegiatan', 'silabusSumber'
          ],
        },
      },
    },
  });

  return JSON.parse((response.text ?? '[]').trim());
}

export async function generateFullTeachingModule(params: {
  subjectName: string;
  jenjang: string;
  fase: string;
  kelas: string;
  semester: number;
  alokasiWaktu: string;
  isArabicSubject: boolean;
  tp: string;
  cp: string;
  materiPokok: string;
  pancaCinta: string[];
  materiInsersi: string;
  dpl: string[];
  pancaCintaContext: string;
}) {
  const ai = getAiClient();
  const arabicInstruction = params.isArabicSubject
    ? 'WAJIB: Karena ini mata pelajaran PAI / Bahasa Arab, sertakan dalil Al-Qur\'an/Hadis atau teks kosakata/dialog Bahasa Arab berharakat lengkap yang dibungkus dalam tag <p dir="rtl" class="font-arabic">...</p> pada bagian Desain Pembelajaran, Pengalaman Belajar, dan Lampiran Bahan Bacaan/LKPD.'
    : '';

  const prompt = `Susun Modul Ajar / RPP lengkap berformat Deep Learning & Kurikulum Berbasis Cinta (KBC) Kemenag RI (Kepdirjen Pendis No. 6077 Tahun 2025).
Mata Pelajaran: ${params.subjectName}
Jenjang/Fase/Kelas/Semester: ${params.jenjang} / ${params.fase} / ${params.kelas} / Semester ${params.semester}
Alokasi Waktu: ${params.alokasiWaktu}
Materi Pokok: ${params.materiPokok}
Capaian Pembelajaran (CP): ${params.cp}
Tujuan Pembelajaran (TP): ${params.tp}
Topik Panca Cinta dipilih (1-2): ${params.pancaCinta.join(', ')}
Materi Insersi awal: ${params.materiInsersi}
Dimensi Profil Lulusan (2-3): ${params.dpl.join(', ')}

Konteks Referensi KBC:
${params.pancaCintaContext}

${arabicInstruction}

Instruksi format HTML:
- Setiap field berakhiran Html diisi HTML bersih dan rapi menggunakan tag <p>, <ul>, <li>, <ol>, <strong>, <em>, <table> (tanpa style inline berlebihan).
- Pada bagian F (Pengalaman Belajar), buat 2 pertemuan lengkap dengan 3 fase Deep Learning:
  1) Memahami (Kegiatan Awal, Berkesadaran / Mindful) lengkap dengan menit
  2) Mengaplikasi (Kegiatan Inti, Bermakna / Meaningful) lengkap dengan menit
  3) Merefleksi (Kegiatan Penutup, Menggembirakan / Joyful) lengkap dengan menit
- Pada bagian G (Asesmen), sertakan asesmen diagnostik/awal, proses/formatif, akhir/sumatif, dan tabel HTML rubrik penilaian singkat.
- Pada bagian I (Lampiran), buatkan LKPD siap pakai, ringkasan bahan bacaan, dan latihan soal singkat.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Anda adalah guru teladan madrasah Kemenag RI penyusun Modul Ajar KBC Deep Learning. Hasilkan seluruh bagian B sampai I secara mendalam, aplikatif, ramah siswa, dan terintegrasi Panca Cinta.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          kesiapan: {
            type: Type.OBJECT,
            properties: {
              pengetahuanAwalHtml: { type: Type.STRING },
              minatHtml: { type: Type.STRING },
              gayaBelajarHtml: { type: Type.STRING },
              kebutuhanKhususHtml: { type: Type.STRING },
            },
            required: ['pengetahuanAwalHtml', 'minatHtml', 'gayaBelajarHtml', 'kebutuhanKhususHtml'],
          },
          temaKbc: {
            type: Type.OBJECT,
            properties: {
              pancaCinta: { type: Type.ARRAY, items: { type: Type.STRING } },
              materiInsersiHtml: { type: Type.STRING },
            },
            required: ['pancaCinta', 'materiInsersiHtml'],
          },
          dpl: { type: Type.ARRAY, items: { type: Type.STRING } },
          desain: {
            type: Type.OBJECT,
            properties: {
              capaianPembelajaranHtml: { type: Type.STRING },
              lintasDisiplinHtml: { type: Type.STRING },
              tujuanPembelajaranHtml: { type: Type.STRING },
              topikPembelajaranHtml: { type: Type.STRING },
              praktikPedagogisHtml: { type: Type.STRING },
              kemitraanHtml: { type: Type.STRING },
              lingkunganBelajarHtml: { type: Type.STRING },
              pemanfaatanDigitalHtml: { type: Type.STRING },
            },
            required: [
              'capaianPembelajaranHtml', 'lintasDisiplinHtml', 'tujuanPembelajaranHtml',
              'topikPembelajaranHtml', 'praktikPedagogisHtml', 'kemitraanHtml',
              'lingkunganBelajarHtml', 'pemanfaatanDigitalHtml',
            ],
          },
          pertemuan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pertemuanKe: { type: Type.INTEGER },
                judulPertemuan: { type: Type.STRING },
                memahamiMenit: { type: Type.INTEGER },
                memahamiHtml: { type: Type.STRING },
                mengaplikasiMenit: { type: Type.INTEGER },
                mengaplikasiHtml: { type: Type.STRING },
                merefleksiMenit: { type: Type.INTEGER },
                merefleksiHtml: { type: Type.STRING },
              },
              required: [
                'pertemuanKe', 'judulPertemuan', 'memahamiMenit', 'memahamiHtml',
                'mengaplikasiMenit', 'mengaplikasiHtml', 'merefleksiMenit', 'merefleksiHtml'
              ],
            },
          },
          asesmen: {
            type: Type.OBJECT,
            properties: {
              diagnostikHtml: { type: Type.STRING },
              formatifHtml: { type: Type.STRING },
              sumatifHtml: { type: Type.STRING },
              rubrikHtml: { type: Type.STRING },
            },
            required: ['diagnostikHtml', 'formatifHtml', 'sumatifHtml', 'rubrikHtml'],
          },
          refleksi: {
            type: Type.OBJECT,
            properties: {
              refleksiGuruHtml: { type: Type.STRING },
              refleksiPesertaDidikHtml: { type: Type.STRING },
            },
            required: ['refleksiGuruHtml', 'refleksiPesertaDidikHtml'],
          },
          lampiran: {
            type: Type.OBJECT,
            properties: {
              lkpdHtml: { type: Type.STRING },
              bahanBacaanHtml: { type: Type.STRING },
              rubrikSoalHtml: { type: Type.STRING },
            },
            required: ['lkpdHtml', 'bahanBacaanHtml', 'rubrikSoalHtml'],
          },
        },
        required: ['title', 'kesiapan', 'temaKbc', 'dpl', 'desain', 'pertemuan', 'asesmen', 'refleksi', 'lampiran'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function refineSectionContent(params: {
  action: 'generate' | 'perbaiki' | 'perpendek' | 'perpanjang' | 'ganti_kbc';
  sectionLabel: string;
  currentContent: string;
  contextInfo: string;
  kbcFocus?: string;
  isArabicSubject?: boolean;
}): Promise<{ html: string }> {
  const ai = getAiClient();
  const actionMap: Record<string, string> = {
    generate: 'Buat konten baru yang lengkap, operasional, dan sesuai prinsip Deep Learning + KBC untuk bagian ini.',
    perbaiki: 'Perbaiki tata bahasa Indonesia baku, kejelasan langkah pedagogis, serta kerapian struktur HTML konten berikut tanpa menghilangkan inti materi.',
    perpendek: 'Ringkas konten berikut menjadi lebih padat, langsung pada poin inti, dan efisien tanpa kehilangan nilai KBC.',
    perpanjang: 'Perkaya dan perluas konten berikut dengan contoh konkret, pertanyaan pemantik, langkah detail, dan integrasi nilai cinta KBC.',
    ganti_kbc: `Ubah nuansa Kurikulum Berbasis Cinta (KBC) pada konten berikut agar lebih menonjolkan topik Panca Cinta: ${params.kbcFocus || 'Cinta Lingkungan / Alam & Cinta Sesama Manusia'}.`,
  };

  const arabicNote = params.isArabicSubject
    ? 'Jika relevan dengan PAI/Bahasa Arab, sertakan teks Arab berharakat dalam <p dir="rtl" class="font-arabic">...</p>.'
    : '';

  const prompt = `Tugas: ${actionMap[params.action] || actionMap.perbaiki}
Nama Bagian: ${params.sectionLabel}
Konteks Modul: ${params.contextInfo}
${arabicNote}

Konten saat ini:
${params.currentContent || '(masih kosong, silakan buat dari awal)'}

Keluarkan hasil sebagai HTML bersih (<p>, <ul>, <li>, <ol>, <strong>, <table>) dalam properti JSON "html".`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Anda adalah asisten penyusun perangkat ajar Madrasah KBC Kemenag RI. Balas hanya JSON valid.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          html: { type: Type.STRING },
        },
        required: ['html'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return { html: parsed.html || params.currentContent };
}

export async function generateMaterialsAndLkpd(params: {
  subjectName: string;
  jenjang: string;
  fase: string;
  kelas: string;
  semester: number;
  isArabicSubject: boolean;
  modulTitle: string;
  tp: string;
  topik: string;
  cp?: string;
  ringkasanMateri?: string;
  subTopik?: string;
  madrasahName?: string;
  pancaCinta: string[];
  materiInsersi: string;
  mode: 'all' | 'lkpd_only';
  modelAktivitas?: string;
  temaDesain?: string;
}) {
  const ai = getAiClient();
  const arabicNote = params.isArabicSubject
    ? 'WAJIB: Karena ini mapel PAI/Bahasa Arab, sertakan teks/dalil/mufradat Arab berharakat lengkap yang sahih dalam tag <p dir="rtl" class="font-arabic">...</p>.'
    : '';

  const modelMap: Record<string, string> = {
    studi_kasus: 'Studi Kasus Nyata & Pemecahan Masalah (untuk field HTML aktivitas1-3: sajikan cerita dilema nyata siswa madrasah + tabel analisis solusi cinta)',
    misi_kelompok: 'Misi Berkelompok 3 Pos (untuk field HTML aktivitas1-3: Pos 1 Tantangan Cepat, Pos 2 Kolaborasi Pemecahan Masalah, Pos 3 Presentasi)',
    teka_teki_jodohkan: 'Permainan Edukatif Menjodohkan & Jurnal Bintang (selaras penuh dengan struktur poster LKPD bergambar)',
    peta_konsep: 'Eksplorasi Visual & Peta Konsep (untuk field HTML aktivitas1-3: lengkapi cabang konsep & bandingkan 2 hal penting)',
    wawancara_observasi: 'Mini Riset / Observasi & Wawancara Singkat (untuk field HTML aktivitas1-3: instrumen pengamatan atau daftar pertanyaan teman madrasah)',
    proyek_aksi_nyata: 'Proyek Mini & Aksi Nyata Panca Cinta (untuk field HTML aktivitas1-3: langkah merancang aksi kebaikan di madrasah)',
  };

  const chosenModelDesc =
    modelMap[params.modelAktivitas || ''] ||
    'Permainan Edukatif Menjodohkan & Jurnal Bintang yang ramah siswa dan terintegrasi Panca Cinta';

  const availableIcons =
    'mendorong, menekuk, menarik, berlari, melompat, mengaji, shalat, berdoa, berbagi, masjid, menanam, sains, kaca_pembesar, kebersihan, buku, menulis, matematika, diskusi, bendera, bintang';

  const groundingContext = [
    params.cp ? `Capaian Pembelajaran (CP): ${params.cp}` : '',
    params.subTopik ? `Fokus Subtopik Banner: ${params.subTopik}` : '',
    params.ringkasanMateri ? `Ringkasan Materi Acuan Guru (WAJIB dijadikan dasar utama soal LKPD):\n${params.ringkasanMateri}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `Susun perangkat Bahan Ajar, LKPD (Lembar Kerja Peserta Didik), dan Media Pembelajaran berbasis Kurikulum Berbasis Cinta (KBC - Kepdirjen Pendis No. 6077 Tahun 2025) dan Deep Learning.
Madrasah: ${params.madrasahName || 'MI AL FIRDAUS'}
Fokus permintaan: ${params.mode === 'lkpd_only' ? 'Utamakan LKPD bergambar yang TAJAM KONSEPNYA, TIDAK RANCU, CERIA, INTERAKTIF, dan ramah dicetak untuk siswa.' : 'Buat lengkap Bahan Ajar, LKPD bergambar yang tajam konsepnya & tidak rancu, serta Daftar Media Pembelajaran.'}
Mata Pelajaran: ${params.subjectName}
Jenjang / Fase / Kelas / Semester: ${params.jenjang} / ${params.fase} / ${params.kelas} / Semester ${params.semester}
Judul / Topik Modul: ${params.modulTitle} (${params.topik})
Tujuan Pembelajaran (TP): ${params.tp}
Topik Panca Cinta: ${params.pancaCinta.join(', ')}
Materi Insersi: ${params.materiInsersi}
Model Variasi Aktivitas (untuk field HTML cadangan): ${chosenModelDesc}
${groundingContext}
${arabicNote}

PRINSIP ANTI-RANCU & KETEPATAN PEDAGOGIS (WAJIB DIPATUHI):
A. Satu Benang Merah Materi Tunggal:
   - Seluruh isi Bahan Ajar dan LKPD WAJIB fokus pada SATU pokok bahasan sesuai Topik, TP, CP, dan Ringkasan Materi Acuan di atas.
   - DILARANG mencampur materi dari bab lain atau memberi contoh yang tidak relevan dengan ${params.subjectName} kelas ${params.kelas} (${params.jenjang}).
   - Sesuaikan kedalaman istilah dan gaya bahasa persis dengan tingkat kognitif siswa ${params.jenjang} ${params.kelas} (sederhana & konkret untuk RA/MI; analitis & tepat istilah untuk MTs/MA).

B. Gaya Poster Edukatif Ceria:
   - "judul": Judul singkat & kuat maksimal 4 kata sesuai topik inti (contoh: "HUKUM BACAAN MAD", "OPERASI HITUNG PECAHAN", "AKTIVITAS GERAK LOKOMOTOR").
   - "subJudul": Pita subjudul singkat yang memperjelas materi pokok (4-6 kata).
   - "temaIlustrasi": pilih tepat satu dari ['olahraga', 'pai_akhlak', 'sains_alam', 'literasi_matematika', 'umum_madrasah'] sesuai mata pelajaran ${params.subjectName}.
   - "sloganBawah": Slogan motivasi singkat penuh semangat untuk pita bawah (maksimal 6 kata).

C. Kegiatan 1 Terstruktur ("kegiatan1Items" — Tarik Garis Ceria / Menjodohkan 1-ke-1 Anti-Rancu):
   - Buat TEPAT 3 atau 4 pasangan soal menjodohkan yang menguji pemahaman inti materi di atas.
   - Setiap item memiliki:
     * "iconKey": pilih salah satu kunci ikon paling relevan dari daftar: [${availableIcons}].
     * "description": clue/petunjuk jelas 1-2 kalimat berupa definisi operasional, ciri khas, potongan arti, atau situasi nyata. DILARANG KERAS menulis persis kata kunci jawaban di dalam kalimat description (jangan membocorkan jawaban seperti "Mendorong seperti mendorong...").
     * "matchLabel": istilah/konsep/hukum/nilai jawaban singkat 1-3 kata HURUF KAPITAL.
   - SYARAT MUTLAK 1-KE-1: Keempat/ketiga "matchLabel" harus saling berbeda tegas (tidak bersinonim atau tumpang tindih), sehingga tiap "description" HANYA cocok dengan TEPAT SATU "matchLabel" dan tidak mungkin ditukar dengan pasangan lain!
   - Isi juga "kegiatan1Judul" (mis. "Kegiatan 1: Tarik Garis Ceria (Menjodohkan)") dan "kegiatan1Instruksi".

D. Kegiatan 2 Terstruktur ("kegiatan2Rows" — Jurnal Praktekku / Bintang Keberhasilan):
   - Buat "kegiatan2Judul" (mis. "Kegiatan 2: Jurnal Praktekku (Bintang Keberhasilan)") dan "kegiatan2Instruksi".
   - Buat "kegiatan2Columns": array tepat 3 tahap progres yang SESUAI karakter mata pelajaran ${params.subjectName}:
     * Untuk PAI / Al-Qur'an Hadis / Fikih / Akidah / Bahasa Arab: mis. ["Memahami", "Mempraktikkan", "Membiasakan"] atau ["Membaca", "Menghafal", "Mengamalkan"].
     * Untuk Matematika / Bahasa / SKI / IPS: mis. ["Paham Konsep", "Latihan Soal", "Mandiri & Teliti"].
     * Untuk Sains / IPAS / PJOK / Prakarya: mis. ["Percobaan 1", "Percobaan 2", "Mandiri"].
   - Buat "kegiatan2Rows": 3 sampai 4 indikator aksi/keterampilan konkret yang langsung melatih materi pada Kegiatan 1 & TP (gunakan kata kerja operasional ramah siswa).

E. Kegiatan 3 Refleksi Emotikon & Catatan Guru:
   - "kegiatan3Judul", "kegiatan3Instruksi", "kegiatan3Opsi" (tepat 3 label singkat perasaan belajar).
   - "catatanGuruHtml": apresiasi singkat & spesifik yang terhubung dengan nilai Panca Cinta (${params.pancaCinta.join(', ')}).

F. Field HTML Lengkap & Selaras:
   - Tetap isi lengkap "aktivitas1Html", "aktivitas2Html" (sertakan tabel HTML interaktif), "aktivitas3Html", "petunjukHtml", "tujuanKbcHtml", "alatBahanHtml", "quoteMotivasi", "ruangKaryaLabel" dengan topik yang PERSIS SAMA agar konsisten di mode editor uraian bebas.
   - Bahan Ajar ("ringkasanMateriHtml", "ilustrasiKontekstualHtml", "nilaiKbcHtml", "contohHtml", "latihanHtml") wajib sinkron dengan isi LKPD.
   - Media Pembelajaran berisi 4–5 rekomendasi media nyata yang menunjang kegiatan di LKPD.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'Anda adalah pakar kurikulum madrasah Kementerian Agama RI dan perancang LKPD pedagogis tingkat lanjut berbasis Kurikulum Berbasis Cinta (KBC). Pastikan setiap pasangan soal menjodohkan bersifat 1-ke-1 mutlak (tidak ambigu, tidak membocorkan jawaban di clue, dan tidak tumpang tindih), seluruh materi terpusat pada satu topik tunggal sesuai jenjang/kelas, serta selaras antara Bahan Ajar dan LKPD. Lakukan pengecekan logis sebelum menulis JSON akhir.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ringkasanMateriHtml: { type: Type.STRING },
          ilustrasiKontekstualHtml: { type: Type.STRING },
          nilaiKbcHtml: { type: Type.STRING },
          contohHtml: { type: Type.STRING },
          latihanHtml: { type: Type.STRING },
          lkpd: {
            type: Type.OBJECT,
            properties: {
              judul: { type: Type.STRING },
              subJudul: { type: Type.STRING },
              temaIlustrasi: { type: Type.STRING },
              quoteMotivasi: { type: Type.STRING },
              ruangKaryaLabel: { type: Type.STRING },
              sloganBawah: { type: Type.STRING },
              kegiatan1Judul: { type: Type.STRING },
              kegiatan1Instruksi: { type: Type.STRING },
              kegiatan1Items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    iconKey: { type: Type.STRING },
                    description: { type: Type.STRING },
                    matchLabel: { type: Type.STRING },
                  },
                  required: ['iconKey', 'description', 'matchLabel'],
                },
              },
              kegiatan2Judul: { type: Type.STRING },
              kegiatan2Instruksi: { type: Type.STRING },
              kegiatan2Columns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              kegiatan2Rows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    iconKey: { type: Type.STRING },
                    label: { type: Type.STRING },
                  },
                  required: ['iconKey', 'label'],
                },
              },
              kegiatan3Judul: { type: Type.STRING },
              kegiatan3Instruksi: { type: Type.STRING },
              kegiatan3Opsi: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              petunjukHtml: { type: Type.STRING },
              tujuanKbcHtml: { type: Type.STRING },
              alatBahanHtml: { type: Type.STRING },
              aktivitas1Html: { type: Type.STRING },
              aktivitas2Html: { type: Type.STRING },
              aktivitas3Html: { type: Type.STRING },
              catatanGuruHtml: { type: Type.STRING },
            },
            required: [
              'judul',
              'subJudul',
              'temaIlustrasi',
              'quoteMotivasi',
              'ruangKaryaLabel',
              'sloganBawah',
              'kegiatan1Judul',
              'kegiatan1Instruksi',
              'kegiatan1Items',
              'kegiatan2Judul',
              'kegiatan2Instruksi',
              'kegiatan2Columns',
              'kegiatan2Rows',
              'kegiatan3Judul',
              'kegiatan3Instruksi',
              'kegiatan3Opsi',
              'petunjukHtml',
              'tujuanKbcHtml',
              'alatBahanHtml',
              'aktivitas1Html',
              'aktivitas2Html',
              'aktivitas3Html',
              'catatanGuruHtml',
            ],
          },
          mediaList: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                type: { type: Type.STRING },
                purpose: { type: Type.STRING },
                howToUse: { type: Type.STRING },
              },
              required: ['name', 'type', 'purpose', 'howToUse'],
            },
          },
        },
        required: ['ringkasanMateriHtml', 'ilustrasiKontekstualHtml', 'nilaiKbcHtml', 'contohHtml', 'latihanHtml', 'lkpd', 'mediaList'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

export async function generateAssessmentPackage(params: {
  subjectName: string;
  jenjang: string;
  fase: string;
  kelas: string;
  isArabicSubject: boolean;
  tujuanPembelajaran: string;
  pancaCinta: string[];
  dpl: string[];
}) {
  const ai = getAiClient();
  const arabicNote = params.isArabicSubject
    ? 'Karena ini mapel PAI/Bahasa Arab, sertakan minimal 1-2 soal/opsi atau kutipan ayat/kosakata Arab berharakat lengkap.'
    : '';

  const prompt = `Susun paket Instrumen Penilaian lengkap berbasis KBC & HOTS untuk:
Mata Pelajaran: ${params.subjectName}
Jenjang / Fase / Kelas: ${params.jenjang} / ${params.fase} / ${params.kelas}
Tujuan Pembelajaran (TP): ${params.tujuanPembelajaran}
Topik Panca Cinta: ${params.pancaCinta.join(', ')}
Dimensi Profil Lulusan (DPL): ${params.dpl.join(', ')}
${arabicNote}

Buat:
- kisiKisi: 4-5 baris kisi-kisi soal (tp, indikator, bentuk: PG/Isian/Uraian/Praktik, level: L1/L2/L3, noSoal)
- soalPg: 5 soal pilihan ganda (soal, opsiA, opsiB, opsiC, opsiD, kunci: A/B/C/D, pembahasan)
- soalIsian: 3 soal isian singkat (soal, kunci)
- soalUraian: 2 soal uraian HOTS bernuansa KBC (soal, pedomanSkor, skorMaks)
- rubrikHtml: tabel HTML rubrik penilaian keterampilan/proyek
- observasiSikap: 3-4 indikator lembar observasi sikap/akhlak terhubung Panca Cinta dan DPL (aspekKbcDpl, indikator, skala)
- penilaianDiriHtml: HTML lembar penilaian diri siswa (ceklis refleksi sikap cinta)
- penilaianSejawatHtml: HTML lembar penilaian teman sejawat
- penilaianProyekHtml: HTML panduan penilaian proyek/praktik/unjuk kerja`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Anda adalah ahli asesmen pendidikan madrasah Kemenag RI (Kurikulum Berbasis Cinta). Balas hanya JSON valid.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          kisiKisi: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                tp: { type: Type.STRING },
                indikator: { type: Type.STRING },
                bentuk: { type: Type.STRING },
                level: { type: Type.STRING },
                noSoal: { type: Type.STRING },
              },
              required: ['tp', 'indikator', 'bentuk', 'level', 'noSoal'],
            },
          },
          soalPg: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                soal: { type: Type.STRING },
                opsiA: { type: Type.STRING },
                opsiB: { type: Type.STRING },
                opsiC: { type: Type.STRING },
                opsiD: { type: Type.STRING },
                kunci: { type: Type.STRING },
                pembahasan: { type: Type.STRING },
              },
              required: ['soal', 'opsiA', 'opsiB', 'opsiC', 'opsiD', 'kunci', 'pembahasan'],
            },
          },
          soalIsian: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                soal: { type: Type.STRING },
                kunci: { type: Type.STRING },
              },
              required: ['soal', 'kunci'],
            },
          },
          soalUraian: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                soal: { type: Type.STRING },
                pedomanSkor: { type: Type.STRING },
                skorMaks: { type: Type.INTEGER },
              },
              required: ['soal', 'pedomanSkor', 'skorMaks'],
            },
          },
          rubrikHtml: { type: Type.STRING },
          observasiSikap: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                aspekKbcDpl: { type: Type.STRING },
                indikator: { type: Type.STRING },
                skala: { type: Type.STRING },
              },
              required: ['aspekKbcDpl', 'indikator', 'skala'],
            },
          },
          penilaianDiriHtml: { type: Type.STRING },
          penilaianSejawatHtml: { type: Type.STRING },
          penilaianProyekHtml: { type: Type.STRING },
        },
        required: [
          'kisiKisi', 'soalPg', 'soalIsian', 'soalUraian', 'rubrikHtml',
          'observasiSikap', 'penilaianDiriHtml', 'penilaianSejawatHtml', 'penilaianProyekHtml',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}

