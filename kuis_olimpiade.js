// =========================================================================
// 1. STATE UTAMA (TERPISAH ANTARA MODE SEKOLAH & MODE OLIMPIADE)
// =========================================================================
let activeTrack = 'school';       // 'school' (Golongan A) atau 'olympiad' (Semua 1-118)
let schoolLayout = 'dimmed';      // 'dimmed' (18 kolom) atau 'compact' (8 kolom IA-VIIIA)
let currentHeatmap = 'category';

const statsByTrack = {
    school:   { score: 0, streak: 0, total: 0, correct: 0 },
    olympiad: { score: 0, streak: 0, total: 0, correct: 0 }
};

let currentQuestion = null;
let answeredCurrent = false;

const ptable = document.getElementById('ptable');
const modal = document.getElementById('modal');

// Sistem Shuffle-Bag Anti-Ulang untuk Tab 2
const _spuDecks = {};
function drawUniqueSpu(deckKey, arr) {
    if (!arr || arr.length === 0) return null;
    if (!_spuDecks[deckKey] || _spuDecks[deckKey].length === 0) {
        const idxList = arr.map((_, i) => i);
        for (let i = idxList.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [idxList[i], idxList[j]] = [idxList[j], idxList[i]];
        }
        _spuDecks[deckKey] = idxList;
    }
    return arr[_spuDecks[deckKey].pop()];
}

const TREND_INFO = {
    category: {
        school: "<strong>Mode Sekolah (Golongan IA–VIIIA):</strong> Klik unsur Golongan A untuk melihat konfigurasi elektron, golongan/periode, dan sifat periodik dasarnya.",
        olympiad: "<strong>Mode Olimpiade (Semua Unsur 1–118):</strong> Seluruh blok s, p, d, dan f aktif penuh untuk eksplorasi konfigurasi anomali dan sifat kuantitatif."
    },
    radius: {
        school: "<strong>Jari-Jari Atom (pm) — Aturan Golongan A:</strong> Dalam 1 periode (kiri → kanan) <em>mengecil</em> karena tarikan inti bertambah. Dalam 1 golongan (atas → bawah) <em>membesar</em> karena jumlah kulit bertambah.",
        olympiad: "<strong>Jari-Jari Atom (pm) — Level OSN:</strong> Perhatikan <strong>Kontraksi Lantanida</strong> (Zr 206 pm ≈ Hf 208 pm; kovalen 160 vs 159 pm) dan <strong>Kontraksi Blok-d</strong> (Al vs Ga) akibat lemahnya shielding orbital 4f & 3d."
    },
    ie: {
        school: "<strong>Energi Ionisasi ke-1 (kJ/mol) — Aturan Golongan A:</strong> Umumnya naik dari kiri ke kanan dan dari bawah ke atas (semakin sukar melepas elektron valensi).",
        olympiad: "<strong>Energi Ionisasi ke-1 (kJ/mol) — Level OSN:</strong> Waspadai anomali subkulit penuh (<strong>Be > B</strong>, <strong>Mg > Al</strong>) dan setengah penuh (<strong>N > O</strong>, <strong>P > S</strong>) serta pergeseran anomali pada IE₂."
    },
    ea: {
        school: "<strong>Afinitas Elektron (kJ/mol dilepaskan):</strong> Unsur nonlogam Golongan VIA dan VIIA (Halogen) melepaskan energi besar saat menangkap elektron membentuk anion.",
        olympiad: "<strong>Afinitas Elektron (kJ/mol) — Level OSN:</strong> Rekor tertinggi dipegang <strong>Cl (348,6 kJ/mol)</strong> melampaui F (328,0 kJ/mol), dan di Golongan VIA <strong>S (200,4) > O (141,0)</strong> akibat tolakan ruang orbital 2p yang sempit."
    },
    en: {
        school: "<strong>Keelektronegatifan (Skala Pauling):</strong> Kecenderungan menarik elektron ikatan. Tertinggi pada <strong>F (3,98)</strong> di kanan atas dan terendah pada logam alkali di kiri bawah.",
        olympiad: "<strong>Keelektronegatifan (Pauling) — Level OSN:</strong> Urutan 4 besar: <strong>F (3,98) > O (3,44) > Cl (3,16) > N (3,04)</strong>. Dipengaruhi pula oleh keadaan hibridisasi (C_sp > C_sp² > C_sp³) dan efek relativistik (Au = 2,54)."
    }
};

// =========================================================================
// 2. SAKELAR UTAMA MODE SEKOLAH vs MODE OLIMPIADE
// =========================================================================
function setTrackMode(track) {
    activeTrack = track;
    document.body.className = `track-${track}`;

    document.getElementById('btn-track-school').classList.toggle('active', track === 'school');
    document.getElementById('btn-track-olympiad').classList.toggle('active', track === 'olympiad');

    const indicator = document.getElementById('track-indicator');
    const layoutBar = document.getElementById('school-layout-bar');

    if (track === 'school') {
        indicator.innerHTML = "Aktif: <strong>Mode Sekolah</strong> — Fokus Golongan IA–VIIIA, Geometri VSEPR dasar, Kepolaran, dan Stoikiometri SMA.";
        layoutBar.classList.remove('hidden');
        document.querySelectorAll('[data-osn-only="true"]').forEach(el => el.classList.add('hidden-leg'));
    } else {
        indicator.innerHTML = "Aktif: <strong>Mode Olimpiade / OSN</strong> — Mencakup <strong>semua 118 unsur</strong>, Anomali IE₁/IE₂/AE/KE, Aturan Slater (Z_eff), MOT, Fajans, dan Stoikiometri Lanjut.";
        layoutBar.classList.add('hidden');
        document.querySelectorAll('[data-osn-only="true"]').forEach(el => el.classList.remove('hidden-leg'));
    }

    updateTrendBanner();
    renderPeriodicTable();
    populateQuizModes();
    updateScoreboardUI();
    generateQuestion();

    if (typeof syncIkatanStoikioTrack === 'function') {
        syncIkatanStoikioTrack(track);
    }
}

function setSchoolLayout(layout) {
    schoolLayout = layout;
    document.getElementById('btn-layout-full').classList.toggle('active', layout === 'dimmed');
    document.getElementById('btn-layout-compact').classList.toggle('active', layout === 'compact');
    renderPeriodicTable();
}

function setHeatmapMode(mode, btn) {
    currentHeatmap = mode;
    document.querySelectorAll('.hm-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    updateTrendBanner();
    renderPeriodicTable();
}

function updateTrendBanner() {
    document.getElementById('trend-banner').innerHTML = TREND_INFO[currentHeatmap][activeTrack];
}

// =========================================================================
// 3. RENDER TABEL PERIODIK (SPU)
// =========================================================================
function getHeatmapColor(mode, el) {
    if (mode === 'category') return null;
    const val = el[mode];
    if (val === null || val === undefined) return "#374151";

    let ratio = 0;
    if (mode === 'radius') ratio = Math.min(1, Math.max(0, (val - 30) / (300 - 30)));
    if (mode === 'ie') ratio = Math.min(1, Math.max(0, (val - 370) / (2380 - 370)));
    if (mode === 'ea') ratio = Math.min(1, Math.max(0, (val + 120) / (350 + 120)));
    if (mode === 'en') ratio = Math.min(1, Math.max(0, (val - 0.7) / (4.0 - 0.7)));

    const hue = Math.round((1 - ratio) * 210);
    return `hsl(${hue}, 88%, 68%)`;
}

function createElementCell(elData, gridRow, gridCol, isLocked) {
    const cell = document.createElement('div');
    cell.className = `element ${currentHeatmap === 'category' ? elData.cat : ''} ${isLocked ? 'locked-el' : ''}`;
    cell.style.gridRow = gridRow;
    cell.style.gridColumn = gridCol;

    if (currentHeatmap !== 'category' && !isLocked) {
        const bg = getHeatmapColor(currentHeatmap, elData);
        cell.style.backgroundColor = bg;
        if (bg === "#374151") cell.style.color = "#9ca3af";
    }

    const groupTag = elData.groupA ? elData.groupA : '';
    let bottomHTML = `<div class="el-name">${elData.name}</div>`;
    if (currentHeatmap !== 'category' && !isLocked) {
        const rawVal = elData[currentHeatmap];
        const dispVal = (rawVal === null || rawVal === undefined) ? 'N/A' : rawVal;
        bottomHTML = `<div class="el-val">${dispVal}</div>`;
    }

    cell.innerHTML = `
        <div class="el-top"><span>${elData.z}</span><span>${groupTag}</span></div>
        <div class="el-sym">${elData.sym}</div>
        ${bottomHTML}
    `;

    if (!isLocked) {
        cell.onclick = () => openElementModal(elData);
    }
    return cell;
}

function renderPeriodicTable() {
    ptable.innerHTML = '';

    if (activeTrack === 'school' && schoolLayout === 'compact') {
        ptable.className = 'periodic-table compact-8';
        const colMap = { 1: 1, 2: 2, 13: 3, 14: 4, 15: 5, 16: 6, 17: 7, 18: 8 };
        const headers = ["IA", "IIA", "IIIA", "IVA", "VA", "VIA", "VIIA", "VIIIA"];

        headers.forEach((h, idx) => {
            const hd = document.createElement('div');
            hd.className = 'group-header';
            hd.style.gridRow = 1;
            hd.style.gridColumn = idx + 1;
            hd.innerText = h;
            ptable.appendChild(hd);
        });

        ELEMENTS_DB.filter(e => e.groupA !== null).forEach(elData => {
            const c = colMap[elData.col];
            const r = elData.row + 1;
            ptable.appendChild(createElementCell(elData, r, c, false));
        });
        return;
    }

    ptable.className = 'periodic-table';
    const isSchoolDimmed = activeTrack === 'school';

    for (let r = 1; r <= 10; r++) {
        for (let c = 1; c <= 18; c++) {
            if (r === 6 && c === 3) {
                const m = document.createElement('div');
                m.className = `gap-marker ${isSchoolDimmed ? 'locked-el' : ''}`;
                m.style.gridRow = r; m.style.gridColumn = c;
                m.innerHTML = '57–71<br>La–Lu';
                ptable.appendChild(m);
                continue;
            }
            if (r === 7 && c === 3) {
                const m = document.createElement('div');
                m.className = `gap-marker ${isSchoolDimmed ? 'locked-el' : ''}`;
                m.style.gridRow = r; m.style.gridColumn = c;
                m.innerHTML = '89–103<br>Ac–Lr';
                ptable.appendChild(m);
                continue;
            }
            if (r === 8) continue;

            const elData = ELEMENTS_DB.find(e => e.row === r && e.col === c);
            if (elData) {
                const isLocked = isSchoolDimmed && elData.groupA === null;
                ptable.appendChild(createElementCell(elData, r, c, isLocked));
            }
        }
    }
}

function openElementModal(el) {
    document.getElementById('m-z').innerText = el.z;
    document.getElementById('m-sym').innerText = el.sym;
    document.getElementById('m-name').innerText = el.name;
    document.getElementById('m-group').innerText = el.groupA
        ? `Golongan ${el.groupA} • Periode ${el.row}`
        : `Blok-${el.row >= 9 ? 'f' : 'd'} • Periode ${el.row >= 9 ? el.row - 3 : el.row}`;
    document.getElementById('m-cat').innerText = `Kategori: ${el.cat.replace('-', ' ').toUpperCase()}`;
    document.getElementById('m-config').innerText = el.config;

    document.getElementById('m-radius').innerText = el.radius ? `${el.radius} pm` : 'Tidak tersedia';
    document.getElementById('m-ie').innerText = el.ie ? `${el.ie} kJ/mol` : 'Tidak tersedia';
    document.getElementById('m-ea').innerText = (el.ea !== null) ? `${el.ea} kJ/mol` : 'Tidak tersedia';
    document.getElementById('m-en').innerText = (el.en !== null) ? `${el.en} (Pauling)` : 'Tidak terdefinisi';

    document.getElementById('m-desc').innerText = el.desc;
    document.getElementById('m-use').innerText = el.use;

    const mBox = document.getElementById('m-box');
    mBox.innerText = el.sym;
    mBox.className = `m-box ${el.cat}`;
    modal.style.display = 'flex';
}

document.getElementById('close-modal').onclick = () => modal.style.display = 'none';
window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

function switchView(viewId, btn) {
    document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    btn.classList.add('active');
}

// =========================================================================
// 4. BANK SOAL KONSEP & ANOMALI SPU (ANTI-ULANG)
// =========================================================================
const SCHOOL_CONCEPT_BANK = [
    {
        topic: "radius",
        title: "Dalam satu periode dari kiri ke kanan (misalnya ₁₁Na ke ₁₇Cl), jari-jari atom semakin mengecil karena...",
        options: [
            "Jumlah kulit elektron tetap sama, sementara jumlah proton di inti bertambah sehingga tarikan inti ke elektron terluar makin kuat",
            "Jumlah kulit elektron berkurang dari kiri ke kanan",
            "Tolakan antar-elektron di kulit terluar menyusutkan awan elektron",
            "Massa atom relatif berkurang dari kiri ke kanan"
        ],
        answer: 0,
        explanation: "Unsur-unsur seperiode memiliki <strong>jumlah kulit elektron yang sama</strong>. Bertambahnya proton memperbesar tarikan inti terhadap elektron valensi sehingga atom menyusut."
    },
    {
        topic: "radius",
        title: "Dalam satu golongan dari atas ke bawah (Li → Na → K → Rb), jari-jari atom semakin membesar karena...",
        options: [
            "Bertambahnya jumlah kulit elektron utama sehingga jarak elektron valensi ke inti makin jauh",
            "Jumlah proton di dalam inti atom berkurang",
            "Energi ionisasi bertambah dari atas ke bawah",
            "Elektron valensi berpindah ke orbital d dan f"
        ],
        answer: 0,
        explanation: "Setiap turun satu periode dalam satu golongan, atom menambah <strong>satu kulit elektron baru</strong> yang lebih jauh dari inti."
    },
    {
        topic: "ie",
        title: "Unsur manakah di antara berikut yang paling mudah melepaskan elektron valensinya membentuk ion positif (+1)?",
        options: ["Sesium (₅₅Cs)", "Kalium (₁₉K)", "Natrium (₁₁Na)", "Litium (₃Li)"],
        answer: 0,
        explanation: "<strong>Sesium (Cs)</strong> berada di bagian bawah Golongan IA dengan jari-jari terbesar sehingga elektron 6s¹ terikat paling lemah (IE₁ = 376 kJ/mol)."
    },
    {
        topic: "ea",
        title: "Mengapa unsur-unsur Golongan VIIA (Halogen) memiliki afinitas elektron jauh lebih besar dibandingkan Golongan IA?",
        options: [
            "Halogen hanya membutuhkan 1 elektron tambahan untuk mencapai konfigurasi oktet gas mulia yang stabil",
            "Logam alkali tidak dapat menerima elektron sama sekali",
            "Jari-jari atom halogen lebih besar daripada logam alkali",
            "Halogen tidak memiliki muatan inti efektif"
        ],
        answer: 0,
        explanation: "Unsur halogen (ns² np⁵) memiliki tarikan inti kuat dan hanya kurang 1 elektron untuk memenuhi subkulit p, sehingga melepaskan energi besar saat menangkap elektron."
    },
    {
        topic: "en",
        title: "Mengapa gas mulia seperti He, Ne, dan Ar umumnya tidak memiliki nilai keelektronegatifan pada skala Pauling dasar?",
        options: [
            "Konfigurasi elektronnya sudah penuh dan stabil sehingga hampir tidak membentuk ikatan kovalen dengan atom lain",
            "Nomor atomnya terlalu kecil untuk diukur",
            "Gas mulia hanya dapat membentuk ikatan ionik",
            "Inti atom gas mulia tidak memiliki proton"
        ],
        answer: 0,
        explanation: "<strong>Keelektronegatifan</strong> mengukur daya tarik elektron <em>dalam suatu ikatan kimia</em>. Karena He, Ne, dan Ar tidak membentuk senyawa stabil, nilai Paulingnya tidak terdefinisi."
    },
    {
        topic: "radius",
        title: "Perbandingan ukuran antara atom netral Klorin (Cl), ion Klorida (Cl⁻), dan ion Kalium (K⁺) yang benar adalah...",
        options: ["K⁺ < Cl < Cl⁻", "Cl < Cl⁻ < K⁺", "Cl⁻ < Cl < K⁺", "Cl < K⁺ < Cl⁻"],
        answer: 0,
        explanation: "<strong>Cl⁻</strong> lebih besar daripada <strong>Cl</strong> karena tambahan 1 elektron memperbesar tolakan antar-elektron, sedangkan <strong>K⁺</strong> paling kecil karena kulit ke-4 telah kosong."
    }
];

const OLYMPIAD_ANOMALIES = [
    {
        topic: "ie",
        title: "Manakah yang memiliki Energi Ionisasi Pertama (IE₁) lebih tinggi antara Berilium (₄Be) dan Boron (₅B)?",
        options: ["Berilium (Be = 900 kJ/mol)", "Boron (B = 801 kJ/mol)", "Keduanya sama besar", "Boron karena muatan intinya +5"],
        answer: 0,
        explanation: "<strong>Be (900 kJ/mol) > B (801 kJ/mol)</strong> karena konfigurasi Be (1s² 2s²) memiliki subkulit 2s penuh yang lebih terikat dekat ke inti dibanding orbital 2p¹ pada Boron."
    },
    {
        topic: "ie",
        title: "Mengapa Energi Ionisasi Pertama Nitrogen (₇N = 1402 kJ/mol) lebih tinggi dibandingkan Oksigen (₈O = 1314 kJ/mol)?",
        options: [
            "Nitrogen memiliki konfigurasi 2p³ setengah penuh tanpa energi berpasangan (pairing energy) di dalam satu orbital 2p",
            "Jari-jari atom Oksigen lebih besar daripada Nitrogen",
            "Oksigen memiliki efek pasangan inert pada orbital 2s",
            "Nitrogen lebih elektronegatif daripada Oksigen"
        ],
        answer: 0,
        explanation: "Pada <strong>₈O (2p⁴)</strong>, elektron ke-4 berpasangan di satu orbital 2p sehingga timbul tolakan elektrostatik (pairing energy) yang mempermudah pelepasan 1 elektron dibanding <strong>₇N (2p³)</strong>."
    },
    {
        topic: "ie",
        title: "[Soal Klasik OSN] Urutan kenaikan Energi Ionisasi KEDUA (IE₂) yang BENAR untuk unsur-unsur Periode 2 berikut adalah...",
        options: [
            "Be < C < B < N < F < O < Ne < Li",
            "Li < Be < B < C < N < O < F < Ne",
            "Li < B < Be < C < O < N < F < Ne",
            "Be < B < C < N < O < F < Ne < Li"
        ],
        answer: 0,
        explanation: "<strong>IE₂</strong> melepaskan elektron dari kation <strong>X⁺</strong>: <strong>Li⁺ (1s²)</strong> tertinggi (7298 kJ/mol), <strong>B⁺ (2s² penuh) > C⁺ (2p¹)</strong>, dan <strong>O⁺ (2p³ setengah penuh) > F⁺ (2p⁴)</strong>."
    },
    {
        topic: "ie",
        title: "Energi Ionisasi Kedua (IE₂) Kromium (₂₄Cr) dan Tembaga (₂₉Cu) melonjak tajam dibanding unsur transisi tetangganya karena...",
        options: [
            "Pelepasan elektron kedua merusak konfigurasi setengah penuh 3d⁵ pada Cr⁺ dan penuh 3d¹⁰ pada Cu⁺",
            "Cr dan Cu tidak memiliki elektron pada subkulit 4s",
            "Jari-jari atom Cr dan Cu paling kecil di periode 4",
            "Orbital 3d memiliki energi lebih tinggi daripada 4p"
        ],
        answer: 0,
        explanation: "Kation <strong>Cr⁺ ([Ar] 3d⁵)</strong> dan <strong>Cu⁺ ([Ar] 3d¹⁰)</strong> sangat stabil sehingga elektron kedua harus diambil dari subkulit 3d tersebut."
    },
    {
        topic: "ea",
        title: "Manakah unsur yang melepaskan energi paling besar saat menangkap satu elektron (Afinitas Elektron pertama paling eksotermis)?",
        options: ["Klorin (₁₇Cl = 348,6 kJ/mol)", "Fluorin (₉F = 328,0 kJ/mol)", "Bromin (₃₅Br = 324,6 kJ/mol)", "Oksigen (₈O = 141,0 kJ/mol)"],
        answer: 0,
        explanation: "<strong>Cl (348,6 kJ/mol) > F (328,0 kJ/mol)</strong> karena kerapatan elektron di orbital 2p Fluorin yang sempit menimbulkan tolakan kuat terhadap elektron baru."
    },
    {
        topic: "ea",
        title: "Dalam Golongan VIA (Kalkogen), urutan besarnya energi yang dilepaskan pada Afinitas Elektron Pertama (EA₁) dari TERBESAR ke TERKECIL adalah...",
        options: ["S > Se > Te > Po > O", "O > S > Se > Te > Po", "Po > Te > Se > S > O", "S > O > Se > Te > Po"],
        answer: 0,
        explanation: "<strong>Oksigen (141,0 kJ/mol)</strong> memiliki EA₁ terendah di Golongan VIA akibat tolakan elektron di orbital 2p yang sempit, sehingga <strong>Belerang (S = 200,4 kJ/mol)</strong> tertinggi."
    },
    {
        topic: "ea",
        title: "Proses O⁻(g) + e⁻ → O²⁻(g) memiliki ΔH = +744 kJ/mol (endotermis). Mengapa proses ini menyerap energi besar?",
        options: [
            "Terjadi tolakan elektrostatik kuat antara anion negatif O⁻ dengan elektron yang bermuatan negatif",
            "Ion O²⁻ belum mencapai konfigurasi gas mulia Neon",
            "Elektron kedua masuk ke kulit ke-3 yang sangat jauh dari inti",
            "Afinitas elektron selalu bersifat endotermis untuk semua nonlogam"
        ],
        answer: 0,
        explanation: "Mendekatkan elektron bermuatan negatif ke ion <strong>O⁻</strong> yang sudah negatif memerlukan energi besar untuk mengatasi gaya tolak Coulomb."
    },
    {
        topic: "en",
        title: "Urutan Keelektronegatifan Pauling untuk empat unsur paling elektronegatif di tabel periodik adalah...",
        options: ["F > O > Cl > N", "F > O > N > Cl", "F > Cl > O > N", "O > F > Cl > N"],
        answer: 0,
        explanation: "Nilai eksak Pauling: <strong>F (3,98) > O (3,44) > Cl (3,16) > N (3,04)</strong>."
    },
    {
        topic: "en",
        title: "Urutan keelektronegatifan efektif atom Karbon berdasarkan keadaan hibridisasinya dari TERBESAR ke TERKECIL adalah...",
        options: ["C(sp) > C(sp²) > C(sp³)", "C(sp³) > C(sp²) > C(sp)", "C(sp²) > C(sp) > C(sp³)", "Ketiganya bernilai 2,55"],
        answer: 0,
        explanation: "Semakin besar <strong>karakter s</strong> (sp = 50% s, sp² = 33,3% s, sp³ = 25% s), semakin dekat elektron ikatan ditarik ke inti karbon: <strong>χ(sp) > χ(sp²) > χ(sp³)</strong>."
    },
    {
        topic: "en",
        title: "Menurut skala Keelektronegatifan Mulliken, keelektronegatifan suatu atom sebanding dengan...",
        options: [
            "½(IE₁ + EA₁) — rata-rata Energi Ionisasi Pertama dan Afinitas Elektron",
            "Selisih IE₁ dan jari-jari kovalen",
            "Z_eff dikali jumlah neutron",
            "Energi kisi dibagi muatan ion"
        ],
        answer: 0,
        explanation: "Robert Mulliken merumuskan <strong>χ_M = ½(IE₁ + EA₁)</strong>."
    },
    {
        topic: "radius",
        title: "Mengapa jari-jari kovalen Hafnium (₇₂Hf = 159 pm) hampir identik dengan Zirkonium (₄₀Zr = 160 pm) meskipun Hf berada satu periode di bawah Zr?",
        options: [
            "Kontraksi Lantanida akibat lemahnya efek perisai (shielding) 14 elektron di subkulit 4f",
            "Hafnium mengalami peluruhan radioaktif",
            "Subkulit 5d pada Hafnium kosong",
            "Muatan inti efektif Zirkonium lebih besar daripada Hafnium"
        ],
        answer: 0,
        explanation: "<strong>Kontraksi Lantanida:</strong> Pengisian 14 elektron orbital 4f memberikan perisai sangat lemah sehingga lonjakan +14 proton menarik kulit terluar ke dalam."
    },
    {
        topic: "radius",
        title: "Akibat Kontraksi Lantanida, sifat kebasaan hidroksida deret Lantanida (₅₇La(OH)₃ hingga ₇₁Lu(OH)₃) berubah dengan pola...",
        options: [
            "Menurun dari La(OH)₃ (paling basa) ke Lu(OH)₃ karena jari-jari Ln³⁺ menyusut dan ikatan Ln–OH makin kovalen",
            "Meningkat dari La(OH)₃ ke Lu(OH)₃",
            "Semua memiliki kekuatan basa yang identik",
            "Lu(OH)₃ lebih basa daripada NaOH"
        ],
        answer: 0,
        explanation: "Penyusutan jari-jari dari <strong>La³⁺ (103 pm) → Lu³⁺ (86 pm)</strong> meningkatkan kerapatan muatan kation sehingga ikatan Ln–OH makin bersifat kovalen (Aturan Fajans)."
    }
];

// =========================================================================
// 5. GENERATOR DINAMIS SPU (ISOELEKTRONIK, LONJAKAN IE, SLATER Z_eff, DLL.)
// =========================================================================
const PROP_META = {
    radius: { label: "Jari-Jari Atom", unit: "pm", adjHigh: "lebih besar", adjLow: "lebih kecil", asc: "terkecil ke terbesar" },
    ie: { label: "Energi Ionisasi Pertama (IE₁)", unit: "kJ/mol", adjHigh: "lebih tinggi", adjLow: "lebih rendah", asc: "terendah ke tertinggi" },
    ea: { label: "Afinitas Elektron (Eksotermis)", unit: "kJ/mol", adjHigh: "lebih besar", adjLow: "lebih kecil", asc: "terendah ke tertinggi" },
    en: { label: "Keelektronegatifan Pauling", unit: "", adjHigh: "lebih elektronegatif", adjLow: "kurang elektronegatif", asc: "terendah ke tertinggi" }
};

function populateQuizModes() {
    const sel = document.getElementById('quiz-mode');
    if (activeTrack === 'school') {
        sel.innerHTML = `
            <option value="mixed">Campuran Sekolah (Semua Tipe Golongan A)</option>
            <option value="spu_spot">1. Tebak Unsur di Peta Tabel SPU (Golongan A)</option>
            <option value="duel">2. Duel 2 Unsur (Seperiode, Segolongan, & Acak)</option>
            <option value="ranking">3. Urutkan 4 Unsur Golongan A (Kecil → Besar)</option>
            <option value="ions">4. Jari-Jari Ion & Deret Isoelektronik (Acak)</option>
            <option value="ie_jump">5. Tebak Golongan & Rumus dari Lonjakan IE (Acak)</option>
            <option value="concept">6. Pemahaman Konsep Tren AE, EI, KE & Jari-Jari</option>
        `;
    } else {
        sel.innerHTML = `
            <option value="mixed">Simulasi Campuran OSN (Semua Tipe 1–118)</option>
            <option value="anomaly">1. Jebakan Anomali AE, EI₁/EI₂, KE & Jari-Jari (OSN)</option>
            <option value="slater">2. Hitung Muatan Inti Efektif (Z_eff — Aturan Slater)</option>
            <option value="ions">3. Deret Isoelektronik & Ion Logam Transisi (Acak)</option>
            <option value="ie_jump">4. Analisis Lonjakan IE₁–IE₆ & Senyawanya (Acak)</option>
            <option value="duel">5. Duel Kuantitatif 2 Unsur (Semua Blok s, p, d, f)</option>
            <option value="ranking">6. Urutkan 4 Unsur (Kecil → Besar)</option>
            <option value="spu_spot">7. Tebak Posisi Unsur di Tabel SPU (1–103)</option>
            <option value="mystery">8. Deduksi Unsur Misterius dari 4 Data Sifat</option>
        `;
    }
}

function getPoolForTrack(prop = null) {
    if (activeTrack === 'school') {
        return ELEMENTS_DB.filter(el => {
            if (el.groupA === null || el.z > 88) return false;
            if (prop && (el[prop] === null || el[prop] === undefined)) return false;
            return true;
        });
    } else {
        return ELEMENTS_DB.filter(el => {
            if (el.z > 103) return false;
            if (prop && (el[prop] === null || el[prop] === undefined)) return false;
            return true;
        });
    }
}

function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function buildSpuSpotQuestion() {
    const pool = getPoolForTrack();
    const target = drawUniqueSpu(`spot_${activeTrack}`, pool);

    const nearby = pool.filter(e => e.z !== target.z && (e.row === target.row || e.col === target.col));
    const distractors = [];
    while (distractors.length < 3) {
        const cand = (nearby.length > 0 && Math.random() > 0.35) ? pickRandom(nearby) : pickRandom(pool);
        if (cand.z !== target.z && !distractors.some(d => d.z === cand.z)) distractors.push(cand);
    }

    let miniGridHTML = '';
    if (activeTrack === 'school') {
        const colMap = { 1: 1, 2: 2, 13: 3, 14: 4, 15: 5, 16: 6, 17: 7, 18: 8 };
        miniGridHTML = `<div class="mini-spu-wrap"><div class="mini-spu" style="grid-template-columns: repeat(8, 28px); grid-template-rows: repeat(7, 26px);">`;
        ELEMENTS_DB.filter(e => e.groupA !== null && e.z <= 88).forEach(el => {
            const isTarget = el.z === target.z;
            miniGridHTML += `<div class="mini-cell ${isTarget ? 'target-cell' : ''}" style="grid-row:${el.row}; grid-column:${colMap[el.col]}">${isTarget ? '?' : ''}</div>`;
        });
        miniGridHTML += `</div></div>`;
    } else {
        miniGridHTML = `<div class="mini-spu-wrap"><div class="mini-spu" style="grid-template-columns: repeat(18, 22px); grid-template-rows: repeat(10, 22px);">`;
        ELEMENTS_DB.filter(e => e.z <= 103).forEach(el => {
            const isTarget = el.z === target.z;
            miniGridHTML += `<div class="mini-cell ${isTarget ? 'target-cell' : ''}" style="grid-row:${el.row}; grid-column:${el.col}">${isTarget ? '?' : ''}</div>`;
        });
        miniGridHTML += `</div></div>`;
    }

    const allOpts = shuffle([target, ...distractors]).map(e => `${e.name} (${e.sym})`);
    const correctText = `${target.name} (${target.sym})`;
    const posDesc = target.groupA
        ? `Golongan <strong>${target.groupA}</strong>, Periode <strong>${target.row}</strong>`
        : `Blok-${target.row >= 9 ? 'f' : 'd'}, Periode <strong>${target.row >= 9 ? target.row - 3 : target.row}</strong>`;

    return {
        typeLabel: "TEBAK UNSUR DI TABEL SPU",
        topicLabel: activeTrack === 'school' ? "POSISI GOLONGAN A" : "POSISI SPU 1–103",
        title: `Perhatikan kotak menyala bertanda <strong>(?)</strong> pada peta Tabel Periodik di bawah (${posDesc}). Unsur apakah itu?`,
        extraHTML: miniGridHTML,
        options: allOpts,
        answer: allOpts.indexOf(correctText),
        explanation: `Posisi tersebut ditempati oleh <strong>${target.name} (${target.sym}, Z = ${target.z})</strong> dengan konfigurasi <code>${target.config}</code>.<br>${target.desc}`
    };
}

function buildDuelQuestion(prop) {
    const pool = getPoolForTrack(prop);
    const traps = ['B-Be', 'N-O', 'Al-Mg', 'P-S', 'Cl-F', 'Cl-N', 'As-Se', 'O-S'];
    let elA = pickRandom(pool);
    let elB = pickRandom(pool);
    let contextTag = "DUEL 2 UNSUR";

    const pattern = Math.random();
    if (pattern < 0.35) {
        const rowCand = pool.filter(e => e.row === elA.row && e.z !== elA.z);
        if (rowCand.length > 0) {
            elB = pickRandom(rowCand);
            contextTag = `DUEL SATU PERIODE (PERIODE ${elA.row})`;
        }
    } else if (pattern < 0.7) {
        const colCand = pool.filter(e => e.col === elA.col && e.z !== elA.z);
        if (colCand.length > 0) {
            elB = pickRandom(colCand);
            contextTag = elA.groupA ? `DUEL SATU GOLONGAN (${elA.groupA})` : `DUEL SATU GOLONGAN`;
        }
    }

    let guard = 0;
    while (guard < 150) {
        const same = elA.z === elB.z || elA[prop] === elB[prop];
        const pair = [elA.sym, elB.sym].sort().join('-');
        const isSchoolTrap = activeTrack === 'school' && traps.includes(pair);
        if (!same && !isSchoolTrap) break;
        elB = pickRandom(pool);
        contextTag = "DUEL 2 UNSUR";
        guard++;
    }

    const meta = PROP_META[prop];
    const askHigher = Math.random() > 0.35;
    const correctEl = askHigher ? (elA[prop] > elB[prop] ? elA : elB) : (elA[prop] < elB[prop] ? elA : elB);
    const winner = elA[prop] > elB[prop] ? elA : elB;
    const loser = elA[prop] > elB[prop] ? elB : elA;
    const posA = elA.groupA ? `Gol. ${elA.groupA}, Per. ${elA.row}` : `Z = ${elA.z}`;
    const posB = elB.groupA ? `Gol. ${elB.groupA}, Per. ${elB.row}` : `Z = ${elB.z}`;

    return {
        typeLabel: contextTag,
        topicLabel: meta.label.toUpperCase(),
        title: `Antara <strong>${elA.name} (${elA.sym})</strong> dan <strong>${elB.name} (${elB.sym})</strong>, manakah yang memiliki <strong>${meta.label}</strong> ${askHigher ? meta.adjHigh : meta.adjLow}?`,
        extraHTML: "",
        options: [`${elA.name} (${elA.sym} — ${posA})`, `${elB.name} (${elB.sym} — ${posB})`],
        answer: correctEl.z === elA.z ? 0 : 1,
        explanation: `<strong>${winner.name} (${winner.sym})</strong> memiliki ${meta.label} ${meta.adjHigh}: <strong>${winner[prop]} ${meta.unit}</strong> dibandingkan <strong>${loser.name} (${loser.sym})</strong>: <strong>${loser[prop]} ${meta.unit}</strong>.`
    };
}

function buildRankingQuestion(prop) {
    const pool = getPoolForTrack(prop);
    const traps = ['B-Be', 'N-O', 'Al-Mg', 'P-S', 'Cl-F', 'Cl-N', 'As-Se', 'O-S'];
    const selected = [];
    let guard = 0;

    while (selected.length < 4 && guard < 250) {
        const cand = pickRandom(pool);
        const dup = selected.some(s => s.z === cand.z || s[prop] === cand[prop]);
        let hasSchoolTrap = false;
        if (activeTrack === 'school') {
            hasSchoolTrap = selected.some(s => traps.includes([s.sym, cand.sym].sort().join('-')));
        }
        if (!dup && !hasSchoolTrap) selected.push(cand);
        guard++;
    }

    const sorted = [...selected].sort((a, b) => a[prop] - b[prop]);
    const correctStr = sorted.map(e => e.sym).join(" < ");
    const wrongSet = new Set([[...sorted].reverse().map(e => e.sym).join(" < ")]);
    while (wrongSet.size < 3) {
        const perm = shuffle(selected).map(e => e.sym).join(" < ");
        if (perm !== correctStr) wrongSet.add(perm);
    }

    const allOpts = shuffle([correctStr, ...Array.from(wrongSet)]);
    const meta = PROP_META[prop];
    const detailList = sorted.map(e => `${e.sym} (${e[prop]} ${meta.unit})`).join(" < ");

    return {
        typeLabel: "URUTKAN 4 UNSUR",
        topicLabel: meta.label.toUpperCase(),
        title: `Urutkan keempat unsur berikut berdasarkan <strong>${meta.label}</strong> dari <strong>${meta.asc}</strong>:<br><span style="color:#93c5fd">${selected.map(e => `${e.name} (${e.sym})`).join(", ")}</span>`,
        extraHTML: "",
        options: allOpts,
        answer: allOpts.indexOf(correctStr),
        explanation: `Urutan eksak dari ${meta.asc}:<br><strong>${detailList}</strong>.`
    };
}

function buildDynamicIonQuestion(topicFilter) {
    const isoSets = [
        { eCount: 2, species: [{ sym: "H⁻", z: 1 }, { sym: "He", z: 2 }, { sym: "Li⁺", z: 3 }, { sym: "Be²⁺", z: 4 }], level: "olympiad" },
        { eCount: 10, species: [{ sym: "N³⁻", z: 7 }, { sym: "O²⁻", z: 8 }, { sym: "F⁻", z: 9 }, { sym: "Na⁺", z: 11 }, { sym: "Mg²⁺", z: 12 }, { sym: "Al³⁺", z: 13 }], level: "school" },
        { eCount: 18, species: [{ sym: "P³⁻", z: 15 }, { sym: "S²⁻", z: 16 }, { sym: "Cl⁻", z: 17 }, { sym: "K⁺", z: 19 }, { sym: "Ca²⁺", z: 20 }], level: "school" },
        { eCount: 18, species: [{ sym: "S²⁻", z: 16 }, { sym: "Cl⁻", z: 17 }, { sym: "Ar", z: 18 }, { sym: "K⁺", z: 19 }, { sym: "Ca²⁺", z: 20 }, { sym: "Sc³⁺", z: 21 }], level: "olympiad" },
        { eCount: 36, species: [{ sym: "Se²⁻", z: 34 }, { sym: "Br⁻", z: 35 }, { sym: "Kr", z: 36 }, { sym: "Rb⁺", z: 37 }, { sym: "Sr²⁺", z: 38 }, { sym: "Y³⁺", z: 39 }], level: "olympiad" }
    ];

    if (activeTrack === 'olympiad' && Math.random() < 0.25) {
        const transSets = [
            { name: "Besi (₂₆Fe)", asc: ["Fe³⁺", "Fe²⁺", "Fe"], vals: "Fe³⁺ (65 pm) < Fe²⁺ (78 pm) < Fe (126 pm)" },
            { name: "Mangan (₂₅Mn)", asc: ["Mn⁴⁺", "Mn³⁺", "Mn²⁺", "Mn"], vals: "Mn⁴⁺ (53 pm) < Mn³⁺ (65 pm) < Mn²⁺ (83 pm) < Mn (127 pm)" },
            { name: "Kromium (₂₄Cr)", asc: ["Cr⁶⁺", "Cr³⁺", "Cr²⁺", "Cr"], vals: "Cr⁶⁺ (44 pm) < Cr³⁺ (62 pm) < Cr²⁺ (80 pm) < Cr (128 pm)" },
            { name: "Tembaga (₂₉Cu)", asc: ["Cu²⁺", "Cu⁺", "Cu"], vals: "Cu²⁺ (73 pm) < Cu⁺ (77 pm) < Cu (128 pm)" }
        ];
        const t = pickOne(transSets);
        const correctStr = t.asc.join(" < ");
        const wrongSet = new Set([[...t.asc].reverse().join(" < ")]);
        while (wrongSet.size < 3) {
            const p = shuffle(t.asc).join(" < ");
            if (p !== correctStr) wrongSet.add(p);
        }
        const opts = shuffle([correctStr, ...Array.from(wrongSet)]);
        return {
            typeLabel: "JARI-JARI ION LOGAM TRANSISI",
            topicLabel: "JARI-JARI ION",
            title: `Urutkan jari-jari spesies <strong>${t.name}</strong> berikut dari <strong>TERKECIL ke TERBESAR</strong>:<br><span style="color:#93c5fd">${shuffle(t.asc).join(", ")}</span>`,
            extraHTML: "",
            options: opts,
            answer: opts.indexOf(correctStr),
            explanation: `Semakin tinggi muatan positif kation pada unsur yang sama, semakin kuat tarikan inti per elektron:<br><strong>${t.vals}</strong>.`
        };
    }

    const validSets = activeTrack === 'school' ? isoSets.filter(s => s.level === 'school') : isoSets;
    const chosenSet = pickOne(validSets);
    const picked4 = shuffle(chosenSet.species).slice(0, 4);
    const askIE = topicFilter === 'ie' || (topicFilter === 'all' && activeTrack === 'olympiad' && Math.random() > 0.55);

    if (askIE) {
        const sortedAsc = [...picked4].sort((a, b) => a.z - b.z);
        const askHighest = Math.random() > 0.4;
        const targetSp = askHighest ? sortedAsc[sortedAsc.length - 1] : sortedAsc[0];
        const opts = shuffle(picked4).map(s => `${s.sym} (Z = ${s.z})`);
        const correctText = `${targetSp.sym} (Z = ${targetSp.z})`;
        return {
            typeLabel: "ENERGI IONISASI SPESI ISOELEKTRONIK",
            topicLabel: "ENERGI IONISASI",
            title: `Keempat spesi berikut bersifat <strong>isoelektronik</strong> (<strong>${chosenSet.eCount} elektron</strong>): <span style="color:#93c5fd">${picked4.map(s => s.sym).join(", ")}</span>.<br>Manakah spesi yang memiliki <strong>Energi Ionisasi paling ${askHighest ? 'tinggi' : 'rendah'}</strong>?`,
            extraHTML: "",
            options: opts,
            answer: opts.indexOf(correctText),
            explanation: `Semua memiliki <strong>${chosenSet.eCount} elektron</strong>. Spesi dengan nomor atom (proton) ${askHighest ? 'terbesar' : 'terkecil'} menarik elektron paling ${askHighest ? 'kuat' : 'lemah'}: <strong>${sortedAsc.map(s => s.sym).join(" < ")}</strong>.`
        };
    } else {
        const sortedRadiusAsc = [...picked4].sort((a, b) => b.z - a.z);
        const correctStr = sortedRadiusAsc.map(s => s.sym).join(" < ");
        const wrongSet = new Set([[...sortedRadiusAsc].reverse().map(s => s.sym).join(" < ")]);
        while (wrongSet.size < 3) {
            const p = shuffle(picked4).map(s => s.sym).join(" < ");
            if (p !== correctStr) wrongSet.add(p);
        }
        const opts = shuffle([correctStr, ...Array.from(wrongSet)]);
        return {
            typeLabel: "DERET ISOELEKTRONIK (ACAK)",
            topicLabel: "JARI-JARI ION",
            title: `Urutkan spesi isoelektronik (<strong>${chosenSet.eCount} elektron</strong>) berikut dari jari-jari <strong>TERKECIL ke TERBESAR</strong>:<br><span style="color:#93c5fd">${picked4.map(s => s.sym).join(", ")}</span>`,
            extraHTML: "",
            options: opts,
            answer: opts.indexOf(correctStr),
            explanation: `Semua memiliki <strong>${chosenSet.eCount} elektron</strong>. Semakin besar jumlah proton (Z), semakin kuat tarikan inti sehingga jari-jari makin kecil:<br><strong>${sortedRadiusAsc.map(s => `${s.sym} (Z=${s.z})`).join(" < ")}</strong>.`
        };
    }
}

function buildDynamicIeJumpQuestion() {
    const candidates = [
        { sym: "Li", name: "Litium", per: 2, grp: "IA", val: 1, ox: "X₂O", cl: "XCl", base: [520, 7298, 11815, 16500, 21400] },
        { sym: "Be", name: "Berilium", per: 2, grp: "IIA", val: 2, ox: "XO", cl: "XCl₂", base: [900, 1757, 14849, 21007, 27200] },
        { sym: "B", name: "Boron", per: 2, grp: "IIIA", val: 3, ox: "X₂O₃", cl: "XCl₃", base: [801, 2427, 3660, 25026, 32827] },
        { sym: "C", name: "Karbon", per: 2, grp: "IVA", val: 4, ox: "XO₂", cl: "XCl₄", base: [1087, 2353, 4621, 6223, 37831] },
        { sym: "Na", name: "Natrium", per: 3, grp: "IA", val: 1, ox: "X₂O", cl: "XCl", base: [496, 4562, 6910, 9543, 13354] },
        { sym: "Mg", name: "Magnesium", per: 3, grp: "IIA", val: 2, ox: "XO", cl: "XCl₂", base: [738, 1451, 7733, 10543, 13630] },
        { sym: "Al", name: "Aluminium", per: 3, grp: "IIIA", val: 3, ox: "X₂O₃", cl: "XCl₃", base: [578, 1817, 2745, 11577, 14842] },
        { sym: "Si", name: "Silikon", per: 3, grp: "IVA", val: 4, ox: "XO₂", cl: "XCl₄", base: [787, 1577, 3232, 4356, 16091] },
        { sym: "P", name: "Fosfor", per: 3, grp: "VA", val: 5, ox: "X₂O₅", cl: "XCl₅", base: [1012, 1907, 2914, 4964, 6274, 21267] },
        { sym: "K", name: "Kalium", per: 4, grp: "IA", val: 1, ox: "X₂O", cl: "XCl", base: [419, 3052, 4420, 5877, 7975] },
        { sym: "Ca", name: "Kalsium", per: 4, grp: "IIA", val: 2, ox: "XO", cl: "XCl₂", base: [590, 1145, 4912, 6491, 8153] },
        { sym: "Ga", name: "Galium", per: 4, grp: "IIIA", val: 3, ox: "X₂O₃", cl: "XCl₃", base: [579, 1979, 2963, 6180, 8299] }
    ];

    const c = drawUniqueSpu('ie_jump_deck', candidates);
    const headers = c.base.map((_, i) => `IE${i + 1}`);
    const values = c.base.map(v => v.toLocaleString('id-ID'));

    if (Math.random() > 0.5) {
        const isOxide = Math.random() > 0.5;
        const correct = isOxide ? `${c.ox} (Golongan ${c.grp})` : `${c.cl} (Golongan ${c.grp})`;
        const allOx = ["X₂O (Golongan IA)", "XO (Golongan IIA)", "X₂O₃ (Golongan IIIA)", "XO₂ (Golongan IVA)", "X₂O₅ (Golongan VA)"];
        const allCl = ["XCl (Golongan IA)", "XCl₂ (Golongan IIA)", "XCl₃ (Golongan IIIA)", "XCl₄ (Golongan IVA)", "XCl₅ (Golongan VA)"];
        const poolOpts = (isOxide ? allOx : allCl).filter(x => x !== correct);
        const opts = shuffle([correct, ...shuffle(poolOpts).slice(0, 3)]);
        return {
            typeLabel: "LONJAKAN IE & RUMUS SENYAWA",
            topicLabel: "ENERGI IONISASI BERTINGKAT",
            title: `Perhatikan data Energi Ionisasi bertingkat (kJ/mol) suatu unsur Golongan Utama <strong>X</strong> berikut. Rumus senyawa ${isOxide ? 'oksida' : 'klorida'} tertinggi yang dibentuk unsur X adalah...`,
            table: { headers, values },
            options: opts,
            answer: opts.indexOf(correct),
            explanation: `Lonjakan ekstrem terjadi setelah <strong>IE${c.val} (${values[c.val - 1]} → ${values[c.val]} kJ/mol)</strong>, menandakan <strong>${c.val} elektron valensi (Golongan ${c.grp})</strong> sehingga membentuk <strong>${isOxide ? c.ox : c.cl}</strong>.`
        };
    } else {
        const correct = `${c.name} (${c.sym} — Golongan ${c.grp})`;
        const others = shuffle(candidates.filter(x => x.sym !== c.sym)).slice(0, 3).map(x => `${x.name} (${x.sym} — Golongan ${x.grp})`);
        const opts = shuffle([correct, ...others]);
        return {
            typeLabel: "IDENTIFIKASI UNSUR DARI DATA IE",
            topicLabel: "ENERGI IONISASI BERTINGKAT",
            title: `Suatu unsur Golongan Utama pada <strong>Periode ${c.per}</strong> memiliki profil Energi Ionisasi (kJ/mol) seperti pada tabel. Unsur tersebut adalah...`,
            table: { headers, values },
            options: opts,
            answer: opts.indexOf(correct),
            explanation: `Lonjakan tajam terjadi antara <strong>IE${c.val} (${values[c.val - 1]})</strong> dan <strong>IE${c.val + 1} (${values[c.val]})</strong>, menandakan <strong>${c.val} elektron valensi (Golongan ${c.grp})</strong> pada Periode ${c.per}, yaitu <strong>${c.name} (${c.sym})</strong>.`
        };
    }
}

function buildSlaterZeffQuestion() {
    const validZ = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 31, 32, 33, 34, 35, 36];
    const z = drawUniqueSpu('slater_deck', validZ);
    const el = ELEMENTS_DB.find(e => e.z === z);

    let sameGrp = 0, nMinus1 = 0, inner = 0, detail = "";
    if (z <= 10) {
        const val = z - 2;
        sameGrp = val - 1; nMinus1 = 2; inner = 0;
        detail = `• Elektron segrup (2s, 2p): ${sameGrp} × 0,35 = ${(sameGrp * 0.35).toFixed(2)}<br>• Kulit (n−1) 1s²: 2 × 0,85 = 1,70`;
    } else if (z <= 18) {
        const val = z - 10;
        sameGrp = val - 1; nMinus1 = 8; inner = 2;
        detail = `• Elektron segrup (3s, 3p): ${sameGrp} × 0,35 = ${(sameGrp * 0.35).toFixed(2)}<br>• Kulit (n−1) 2s²2p⁶: 8 × 0,85 = 6,80<br>• Kulit dalam (1s²): 2 × 1,00 = 2,00`;
    } else if (z <= 20) {
        const val = z - 18;
        sameGrp = val - 1; nMinus1 = 8; inner = 10;
        detail = `• Elektron segrup (4s): ${sameGrp} × 0,35 = ${(sameGrp * 0.35).toFixed(2)}<br>• Kulit (n−1) 3s²3p⁶: 8 × 0,85 = 6,80<br>• Kulit dalam (1s²–2p⁶): 10 × 1,00 = 10,00`;
    } else {
        const val = z - 28;
        sameGrp = val - 1; nMinus1 = 18; inner = 10;
        detail = `• Elektron segrup (4s, 4p): ${sameGrp} × 0,35 = ${(sameGrp * 0.35).toFixed(2)}<br>• Kulit (n−1) 3s²3p⁶3d¹⁰: 18 × 0,85 = 15,30<br>• Kulit dalam (1s²–2p⁶): 10 × 1,00 = 10,00`;
    }

    const sConst = Number((sameGrp * 0.35 + nMinus1 * 0.85 + inner * 1.00).toFixed(2));
    const zEff = Number((z - sConst).toFixed(2));
    const fmt = n => n.toFixed(2).replace('.', ',');

    const correct = `Z_eff = ${fmt(zEff)} (dengan S = ${fmt(sConst)})`;
    const opts = shuffle([
        correct,
        `Z_eff = ${fmt(zEff + 0.35)} (dengan S = ${fmt(sConst - 0.35)})`,
        `Z_eff = ${fmt(zEff + 1.50)} (dengan S = ${fmt(sConst - 1.50)})`,
        `Z_eff = ${fmt(sConst)} (dengan S = ${fmt(zEff)})`
    ]);

    return {
        typeLabel: "ATURAN SLATER (MUATAN INTI EFEKTIF)",
        topicLabel: "PERISAI ELEKTRON (Z_eff)",
        title: `Berdasarkan <strong>Aturan Slater</strong>, hitunglah muatan inti efektif (<strong>Z<sub>eff</sub></strong>) yang dirasakan elektron valensi terluar pada atom netral <strong>${el.name} (<sub>${el.z}</sub>${el.sym})</strong> [<code>${el.config}</code>]:`,
        extraHTML: "",
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `Perhitungan konstanta perisai (S) untuk elektron valensi <strong>${el.sym} (Z = ${z})</strong>:<br>${detail}<br>• Total S = <strong>${fmt(sConst)}</strong> → <strong>Z<sub>eff</sub> = Z − S = ${z} − ${fmt(sConst)} = ${fmt(zEff)}</strong>.`
    };
}

function buildMysteryQuestion() {
    const pool = getPoolForTrack('en').filter(e => e.z <= 54);
    const target = drawUniqueSpu('mystery_deck', pool);
    const distractors = [];
    while (distractors.length < 3) {
        const d = pickRandom(pool);
        if (d.z !== target.z && !distractors.some(x => x.z === d.z)) distractors.push(d);
    }

    const allOpts = shuffle([target, ...distractors]).map(e => `${e.name} (${e.sym}) — Z = ${e.z}`);
    const correctText = `${target.name} (${target.sym}) — Z = ${target.z}`;

    return {
        typeLabel: "TEBAK UNSUR MISTERIUS",
        topicLabel: "DEDUKSI KUANTITATIF",
        title: `Identifikasi unsur <strong>X</strong> berdasarkan data berikut:<br>
        • Periode <strong>${target.row}</strong> (${target.cat.toUpperCase()})<br>
        • Jari-jari atom: <strong>${target.radius} pm</strong> | Energi Ionisasi ke-1: <strong>${target.ie} kJ/mol</strong><br>
        • Afinitas Elektron: <strong>${target.ea} kJ/mol</strong> | Keelektronegatifan: <strong>${target.en}</strong>`,
        extraHTML: "",
        options: allOpts,
        answer: allOpts.indexOf(correctText),
        explanation: `Unsur X adalah <strong>${target.name} (${target.sym}, Z = ${target.z})</strong> dengan konfigurasi <code>${target.config}</code>.<br>${target.desc}`
    };
}

// =========================================================================
// 6. PENGENDALI UTAMA GENERATOR & SKOR TAB 2
// =========================================================================
function generateQuestion() {
    answeredCurrent = false;
    document.getElementById('explanation-box').classList.add('hidden');
    document.getElementById('q-extra-data').innerHTML = '';

    const modeSelect = document.getElementById('quiz-mode').value;
    const topicSelect = document.getElementById('quiz-topic').value;
    const topics = ['radius', 'ie', 'ea', 'en'];
    const activeTopic = topicSelect === 'all' ? pickRandom(topics) : topicSelect;

    let chosenMode = modeSelect;
    if (modeSelect === 'mixed') {
        const poolModes = activeTrack === 'school'
            ? ['spu_spot', 'duel', 'ranking', 'ions', 'ie_jump', 'concept']
            : ['anomaly', 'anomaly', 'slater', 'ions', 'ie_jump', 'duel', 'ranking', 'spu_spot', 'mystery'];
        chosenMode = pickRandom(poolModes);
    }

    let qObj = null;
    if (chosenMode === 'spu_spot') qObj = buildSpuSpotQuestion();
    else if (chosenMode === 'duel') qObj = buildDuelQuestion(activeTopic);
    else if (chosenMode === 'ranking') qObj = buildRankingQuestion(activeTopic);
    else if (chosenMode === 'ions') qObj = buildDynamicIonQuestion(topicSelect);
    else if (chosenMode === 'ie_jump') qObj = buildDynamicIeJumpQuestion();
    else if (chosenMode === 'slater') qObj = buildSlaterZeffQuestion();
    else if (chosenMode === 'concept') {
        const filtered = SCHOOL_CONCEPT_BANK.filter(q => topicSelect === 'all' || q.topic === topicSelect);
        const raw = drawUniqueSpu(`sc_concept_${topicSelect}`, filtered.length ? filtered : SCHOOL_CONCEPT_BANK);
        const correctStr = raw.options[raw.answer];
        const shOpts = shuffle(raw.options);
        qObj = { typeLabel: "KONSEP TREN PERIODIK", topicLabel: PROP_META[raw.topic].label.toUpperCase(), title: raw.title, extraHTML: "", options: shOpts, answer: shOpts.indexOf(correctStr), explanation: raw.explanation };
    } else if (chosenMode === 'anomaly') {
        const filtered = OLYMPIAD_ANOMALIES.filter(q => topicSelect === 'all' || q.topic === topicSelect);
        const raw = drawUniqueSpu(`osn_anom_${topicSelect}`, filtered.length ? filtered : OLYMPIAD_ANOMALIES);
        const correctStr = raw.options[raw.answer];
        const shOpts = shuffle(raw.options);
        qObj = { typeLabel: "ANOMALI & KONSEP OSN", topicLabel: PROP_META[raw.topic].label.toUpperCase(), title: raw.title, extraHTML: "", options: shOpts, answer: shOpts.indexOf(correctStr), explanation: raw.explanation };
    } else {
        qObj = buildMysteryQuestion();
    }

    currentQuestion = qObj;

    document.getElementById('q-track-badge').innerText = activeTrack === 'school' ? "🏫 MODE SEKOLAH (GOL. A)" : "🏆 MODE OLIMPIADE (1–118)";
    document.getElementById('q-type-badge').innerText = qObj.typeLabel;
    document.getElementById('q-topic-badge').innerText = qObj.topicLabel;
    document.getElementById('q-title').innerHTML = qObj.title;

    if (qObj.table) {
        const ths = qObj.table.headers.map(h => `<th>${h}</th>`).join('');
        const tds = qObj.table.values.map(v => `<td><strong>${v}</strong></td>`).join('');
        document.getElementById('q-extra-data').innerHTML = `<table class="ie-table"><thead><tr>${ths}</tr></thead><tbody><tr>${tds}</tr></tbody></table>`;
    } else if (qObj.extraHTML) {
        document.getElementById('q-extra-data').innerHTML = qObj.extraHTML;
    }

    const optGrid = document.getElementById('options-grid');
    optGrid.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];
    qObj.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span class="opt-key">${letters[idx]}</span><span>${optText}</span>`;
        btn.onclick = () => submitAnswer(idx);
        optGrid.appendChild(btn);
    });
}

function submitAnswer(selectedIdx) {
    if (answeredCurrent || !currentQuestion) return;
    answeredCurrent = true;

    const st = statsByTrack[activeTrack];
    st.total++;

    const buttons = document.querySelectorAll('#options-grid .option-btn');
    buttons.forEach(b => b.disabled = true);

    const expBox = document.getElementById('explanation-box');
    const expStatus = document.getElementById('exp-status');

    if (selectedIdx === currentQuestion.answer) {
        buttons[selectedIdx].classList.add('correct');
        st.score += 100 + (st.streak * 15);
        st.streak++;
        st.correct++;
        expBox.className = 'explanation-box';
        expStatus.innerText = "✓ Benar! (+100 Poin + Bonus Streak)";
    } else {
        buttons[selectedIdx].classList.add('wrong');
        buttons[currentQuestion.answer].classList.add('correct');
        st.streak = 0;
        expBox.className = 'explanation-box wrong-exp';
        expStatus.innerText = "✗ Kurang Tepat — Simak Pembahasan:";
    }

    document.getElementById('exp-text').innerHTML = currentQuestion.explanation;
    updateScoreboardUI();
}

function updateScoreboardUI() {
    const st = statsByTrack[activeTrack];
    document.getElementById('score-mode-label').innerText = activeTrack === 'school' ? "Skor Sekolah" : "Skor OSN";
    document.getElementById('score-val').innerText = st.score;
    document.getElementById('streak-val').innerText = `${st.streak} 🔥`;
    document.getElementById('total-val').innerText = st.total;
    document.getElementById('acc-val').innerText = st.total > 0 ? `${Math.round((st.correct / st.total) * 100)}%` : "0%";
}

// Pintasan Keyboard Global
document.addEventListener('keydown', (e) => {
    const activeView = document.querySelector('.view-section.active');
    if (!activeView) return;

    const isNum = ['1', '2', '3', '4'].includes(e.key);
    const isEnter = e.key === 'Enter';
    if (!isNum && !isEnter) return;

    const idx = parseInt(e.key) - 1;

    if (activeView.id === 'quiz-view') {
        if (isNum && !answeredCurrent) {
            const btns = document.querySelectorAll('#options-grid .option-btn');
            if (btns[idx]) submitAnswer(idx);
        } else if (isEnter && answeredCurrent) {
            generateQuestion();
        }
    } else if (activeView.id === 'bonding-view' && document.getElementById('bond-quiz-panel').classList.contains('active')) {
        if (isNum && !answeredBondQ) {
            const btns = document.querySelectorAll('#bond-options-grid .option-btn');
            if (btns[idx]) submitBondAnswer(idx);
        } else if (isEnter && answeredBondQ) {
            generateBondQuestion();
        }
    } else if (activeView.id === 'stoich-view' && document.getElementById('stoich-quiz-panel').classList.contains('active')) {
        if (isNum && !answeredStoichQ) {
            const btns = document.querySelectorAll('#stoich-options-grid .option-btn');
            if (btns[idx]) submitStoichAnswer(idx);
        } else if (isEnter && answeredStoichQ) {
            generateStoichQuestion();
        }
    }
});

// Inisialisasi Awal
setTrackMode('school');