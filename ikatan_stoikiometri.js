// =========================================================================
// MODUL IKATAN KIMIA & STOIKIOMETRI (DUAL MODE: SEKOLAH & OLIMPIADE OSN)
// =========================================================================

let bondStoichTrack = 'school';
let currentBondQ = null;
let answeredBondQ = false;

let currentStoichQ = null;
let answeredStoichQ = false;

const bondStatsByTrack = {
    school:   { score: 0, streak: 0, total: 0, correct: 0 },
    olympiad: { score: 0, streak: 0, total: 0, correct: 0 }
};

const stoichStatsByTrack = {
    school:   { score: 0, streak: 0, total: 0, correct: 0 },
    olympiad: { score: 0, streak: 0, total: 0, correct: 0 }
};

// Sistem Shuffle-Bag (Anti-Ulang sebelum 1 dek soal habis)
const _bsDecks = {};
function drawUniqueItem(deckKey, arr) {
    if (!arr || arr.length === 0) return null;
    if (!_bsDecks[deckKey] || _bsDecks[deckKey].length === 0) {
        const idxList = arr.map((_, i) => i);
        for (let i = idxList.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [idxList[i], idxList[j]] = [idxList[j], idxList[i]];
        }
        _bsDecks[deckKey] = idxList;
    }
    return arr[_bsDecks[deckKey].pop()];
}

function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArr(arr) {
    const c = [...arr];
    for (let i = c.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [c[i], c[j]] = [c[j], c[i]];
    }
    return c;
}

function fmtNum(n, dec = 2) {
    return Number(n.toFixed(dec)).toString().replace('.', ',');
}

function switchSubPanel(panelId, btn) {
    const parent = btn.closest('.quiz-container');
    parent.querySelectorAll('.sub-panel').forEach(p => p.classList.remove('active'));
    parent.querySelectorAll('.sub-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(panelId).classList.add('active');
    btn.classList.add('active');
}

// Sinkronisasi otomatis saat sakelar Sekolah / OSN di header ditekan
function syncIkatanStoikioTrack(track) {
    bondStoichTrack = track;

    const bondSel = document.getElementById('bond-quiz-mode');
    const stoichSel = document.getElementById('stoich-quiz-mode');

    if (track === 'school') {
        bondSel.innerHTML = `
            <option value="mixed">Campuran Ikatan Kimia (Kurikulum SMA)</option>
            <option value="predict_bond">1. Prediksi Ikatan Ionik / Kovalen & Rumus Senyawa</option>
            <option value="vsepr">2. Geometri Molekul VSEPR, Sudut & Kepolaran</option>
            <option value="concept">3. Ikatan Koordinasi, Logam & Gaya Antarmolekul</option>
        `;
        stoichSel.innerHTML = `
            <option value="mixed">Campuran Stoikiometri SMA (Angka Acak)</option>
            <option value="mol_basic">1. Jembatan Mol (Massa, Volume STP/RTP, Partikel)</option>
            <option value="percent_comp">2. Kadar Unsur (%) & Massa Molekul (Mᵣ)</option>
            <option value="empirical_basic">3. Rumus Empiris & Rumus Molekul</option>
            <option value="limiting_basic">4. Pereaksi Pembatas (Limiting Reagent)</option>
            <option value="molarity_mix">5. Molaritas, Pengenceran & Pencampuran Larutan</option>
        `;
    } else {
        bondSel.innerHTML = `
            <option value="mixed">Simulasi Campuran Ikatan Kimia (OSN)</option>
            <option value="mot">1. Teori Orbital Molekul (MOT), Orde Ikatan & Magnetik</option>
            <option value="vsepr_adv">2. VSEPR Lanjut, Hibridisasi & Ion Poliatomik</option>
            <option value="fajans">3. Aturan Fajans, Energi Kisi & Ikatan Lanjut</option>
            <option value="predict_bond">4. Kepolaran Ikatan (Δχ) & Rumus Senyawa</option>
        `;
        stoichSel.innerHTML = `
            <option value="mixed">Simulasi Campuran Stoikiometri OSN (Angka Acak)</option>
            <option value="ideal_gas">1. Hukum Gas Ideal (PV = nRT) & Massa Jenis Gas</option>
            <option value="hydrate_comb">2. Senyawa Hidrat & Analisis Pembakaran</option>
            <option value="percent_yield">3. Pereaksi Pembatas & Rendemen (Percent Yield)</option>
            <option value="titration_redox">4. Stoikiometri Titrasi & Reaksi Redoks</option>
            <option value="mixture_calc">5. Analisis Campuran 2 Zat (Persamaan Simultan)</option>
        `;
    }

    updateBondScoreUI();
    updateStoichScoreUI();
    renderBondLab();
    renderStoichLab();
    generateBondQuestion();
    generateStoichQuestion();
}

// =========================================================================
// BAGIAN A: DATABASE & ENGINE IKATAN KIMIA
// =========================================================================
const VSEPR_DB = [
    { formula: "BeCl₂", domain: "AX₂", pei: 2, peb: 0, hyb: "sp", shape: "Linear", angle: "180°", polar: "Nonpolar", level: "school", note: "2 domain ikatan tanpa PEB saling tolak simetris 180° sehingga momen dipol saling meniadakan." },
    { formula: "CO₂", domain: "AX₂", pei: 2, peb: 0, hyb: "sp", shape: "Linear", angle: "180°", polar: "Nonpolar", level: "school", note: "Ikatan rangkap C=O dihitung 1 domain; bentuk linear simetris membuat molekul nonpolar." },
    { formula: "BF₃", domain: "AX₃", pei: 3, peb: 0, hyb: "sp²", shape: "Trigonal Planar", angle: "120°", polar: "Nonpolar", level: "school", note: "3 pasangan elektron ikatan simetris pada satu bidang datar dengan sudut 120°." },
    { formula: "SO₂", domain: "AX₂E", pei: 2, peb: 1, hyb: "sp²", shape: "Bentuk V (Bengkok)", angle: "< 120°", polar: "Polar", level: "school", note: "1 PEB pada atom S menekan kedua ikatan S=O sehingga molekul asimetris dan polar." },
    { formula: "CH₄", domain: "AX₄", pei: 4, peb: 0, hyb: "sp³", shape: "Tetrahedral", angle: "109,5°", polar: "Nonpolar", level: "school", note: "4 domain ikatan identik mengarah ke sudut-sudut tetrahedron simetris." },
    { formula: "NH₃", domain: "AX₃E", pei: 3, peb: 1, hyb: "sp³", shape: "Piramida Trigonal", angle: "107°", polar: "Polar", level: "school", note: "1 PEB pada N menekan sudut H–N–H menjadi 107° karena tolakan PEB–PEI > PEI–PEI." },
    { formula: "H₂O", domain: "AX₂E₂", pei: 2, peb: 2, hyb: "sp³", shape: "Bentuk V (Bengkok)", angle: "104,5°", polar: "Polar", level: "school", note: "2 PEB pada atom O mempersempit sudut H–O–H menjadi 104,5°." },
    { formula: "PCl₅", domain: "AX₅", pei: 5, peb: 0, hyb: "sp³d", shape: "Bipiramida Trigonal", angle: "90° & 120°", polar: "Nonpolar", level: "school", note: "3 atom Cl ekuatorial (120°) dan 2 atom Cl aksial (90°); simetris nonpolar." },
    { formula: "SF₄", domain: "AX₄E", pei: 4, peb: 1, hyb: "sp³d", shape: "Jungkat-Jungkit (Seesaw)", angle: "< 90° & < 120°", polar: "Polar", level: "school", note: "1 PEB menempati posisi ekuatorial bipiramida trigonal untuk meminimalkan tolakan 90°." },
    { formula: "ClF₃", domain: "AX₃E₂", pei: 3, peb: 2, hyb: "sp³d", shape: "Bentuk T (T-Shaped)", angle: "< 90°", polar: "Polar", level: "school", note: "2 PEB di posisi ekuatorial menyisakan 3 ikatan Cl–F membentuk huruf T." },
    { formula: "XeF₂", domain: "AX₂E₃", pei: 2, peb: 3, hyb: "sp³d", shape: "Linear", angle: "180°", polar: "Nonpolar", level: "school", note: "Ketiga PEB di bidang ekuatorial (120°) membuat 2 atom F berada lurus di sumbu aksial 180° (Nonpolar)." },
    { formula: "SF₆", domain: "AX₆", pei: 6, peb: 0, hyb: "sp³d²", shape: "Oktahedral", angle: "90°", polar: "Nonpolar", level: "school", note: "6 ikatan S–F simetris di sumbu x, y, z dengan sudut 90°." },
    { formula: "BrF₅", domain: "AX₅E", pei: 5, peb: 1, hyb: "sp³d²", shape: "Piramida Segiempat", angle: "< 90°", polar: "Polar", level: "school", note: "1 PEB di salah satu puncak oktahedron mendorong 4 atom F basal sedikit ke atas." },
    { formula: "XeF₄", domain: "AX₄E₂", pei: 4, peb: 2, hyb: "sp³d²", shape: "Segiempat Planar", angle: "90°", polar: "Nonpolar", level: "school", note: "2 PEB berposisi trans (180°) sehingga keempat ikatan Xe–F datar simetris (Nonpolar)." },
    { formula: "I₃⁻", domain: "AX₂E₃", pei: 2, peb: 3, hyb: "sp³d", shape: "Linear", angle: "180°", polar: "Ion Simetris", level: "olympiad", note: "Atom pusat I memiliki 7 + 1 + 2 = 10 elektron valensi (2 PEI + 3 PEB di posisi ekuatorial) → Linear." },
    { formula: "ICl₄⁻", domain: "AX₄E₂", pei: 4, peb: 2, hyb: "sp³d²", shape: "Segiempat Planar", angle: "90°", polar: "Ion Simetris", level: "olympiad", note: "Atom pusat I memiliki 7 + 1 + 4 = 12 elektron valensi (4 PEI + 2 PEB trans) → Segiempat Planar." },
    { formula: "XeOF₄", domain: "AX₅E", pei: 5, peb: 1, hyb: "sp³d²", shape: "Piramida Segiempat", angle: "< 90°", polar: "Polar", level: "olympiad", note: "Ikatan rangkap Xe=O dihitung 1 domain + 4 ikatan Xe–F + 1 PEB → Piramida Segiempat." }
];

const MOT_DB = [
    { sp: "H₂", valE: 2, bo: "1", mag: "Diamagnetik", unpaired: 0, note: "(σ₁s)² → ½(2 − 0) = 1; semua elektron berpasangan." },
    { sp: "He₂⁺", valE: 3, bo: "0,5", mag: "Paramagnetik", unpaired: 1, note: "(σ₁s)²(σ*₁s)¹ → ½(2 − 1) = 0,5; memiliki 1 elektron tak berpasangan." },
    { sp: "B₂", valE: 6, bo: "1", mag: "Paramagnetik", unpaired: 2, note: "Karena s-p mixing, orbital π₂p lebih rendah dari σ₂p: (σ₂s)²(σ*₂s)²(π₂p)², sehingga memiliki 2 elektron tak berpasangan!" },
    { sp: "C₂", valE: 8, bo: "2", mag: "Diamagnetik", unpaired: 0, note: "(σ₂s)²(σ*₂s)²(π₂p)⁴ → orde ikatan 2 (terdiri dari dua ikatan π murni!) dan diamagnetik." },
    { sp: "N₂", valE: 10, bo: "3", mag: "Diamagnetik", unpaired: 0, note: "(σ₂s)²(σ*₂s)²(π₂p)⁴(σ₂p)² → orde ikatan 3 (ikatan rangkap tiga sangat kuat)." },
    { sp: "N₂⁺", valE: 9, bo: "2,5", mag: "Paramagnetik", unpaired: 1, note: "Melepas 1 elektron dari orbital ikatan σ₂p menurunkan orde ikatan dari 3 menjadi 2,5 dan ikatannya melemah." },
    { sp: "O₂", valE: 12, bo: "2", mag: "Paramagnetik", unpaired: 2, note: "(σ₂s)²(σ*₂s)²(σ₂p)²(π₂p)⁴(π*₂p)² → 2 elektron tak berpasangan di orbital anti-ikatan π*₂p." },
    { sp: "O₂⁺ (Dioksigenil)", valE: 11, bo: "2,5", mag: "Paramagnetik", unpaired: 1, note: "Pelepasan 1 elektron dari orbital anti-ikatan π*₂p justru menaikkan orde ikatan dari 2 menjadi 2,5 (ikatan memendek & menguat)." },
    { sp: "O₂⁻ (Superoksida)", valE: 13, bo: "1,5", mag: "Paramagnetik", unpaired: 1, note: "Penambahan 1 elektron ke orbital anti-ikatan π*₂p menurunkan orde ikatan menjadi 1,5." },
    { sp: "O₂²⁻ (Peroksida)", valE: 14, bo: "1", mag: "Diamagnetik", unpaired: 0, note: "Orbital π*₂p terisi penuh 4 elektron → orde ikatan turun menjadi 1 dan bersifat diamagnetik." },
    { sp: "F₂", valE: 14, bo: "1", mag: "Diamagnetik", unpaired: 0, note: "14 elektron valensi → orde ikatan ½(8 − 6) = 1 dan diamagnetik." },
    { sp: "NO", valE: 11, bo: "2,5", mag: "Paramagnetik", unpaired: 1, note: "11 elektron valensi → orde ikatan ½(8 − 3) = 2,5 dengan 1 elektron tak berpasangan di π*." },
    { sp: "NO⁺ (Nitrosonium)", valE: 10, bo: "3", mag: "Diamagnetik", unpaired: 0, note: "Isoelektronik dengan N₂ dan CO (10 elektron valensi) → orde ikatan 3 dan diamagnetik." },
    { sp: "CO", valE: 10, bo: "3", mag: "Diamagnetik", unpaired: 0, note: "Isoelektronik dengan N₂ (10 elektron valensi) → orde ikatan 3 dan diamagnetik." }
];

const SCHOOL_BOND_BANK = [
    {
        title: "Unsur ₁₂Mg (Golongan IIA) bereaksi dengan unsur ₁₇Cl (Golongan VIIA). Jenis ikatan dan rumus senyawa yang terbentuk adalah...",
        options: ["Ikatan ionik dengan rumus MgCl₂", "Ikatan kovalen nonpolar dengan rumus MgCl₂", "Ikatan ionik dengan rumus Mg₂Cl", "Ikatan kovalen koordinasi dengan rumus MgCl"],
        answer: 0,
        explanation: "Mg melepas 2 elektron (Mg²⁺) dan tiap Cl menangkap 1 elektron (Cl⁻). Serah terima elektron membentuk <strong>ikatan ionik MgCl₂</strong>."
    },
    {
        title: "Pada pembentukan ion amonium (NH₄⁺) dari NH₃ + H⁺ → NH₄⁺, terdapat ikatan kovalen koordinasi. Pasangan elektron pada ikatan tersebut berasal dari...",
        options: ["Pasangan elektron bebas (PEB) milik atom N pada NH₃", "Elektron valensi milik ion H⁺", "Penggunaan bersama 1 elektron N dan 1 elektron H⁺", "Transfer proton dari NH₃ ke ion H⁺"],
        answer: 0,
        explanation: "Ion H⁺ tidak memiliki elektron, sehingga atom N pada NH₃ menyumbangkan <strong>1 PEB-nya</strong> untuk dipakai bersama sebagai <strong>ikatan kovalen koordinasi</strong>."
    },
    {
        title: "Mengapa titik didih air (H₂O, Mᵣ = 18) jauh lebih tinggi (+100 °C) dibandingkan hidrogen sulfida (H₂S, Mᵣ = 34; titik didih -60 °C)?",
        options: ["Antarmolekul H₂O membentuk ikatan hidrogen yang kuat, sedangkan H₂S hanya gaya dipol-dipol lemah", "Ikatan kovalen O–H di dalam molekul H₂O lebih mudah putus saat dipanaskan", "Massa molekul relatif H₂O lebih besar daripada H₂S", "Molekul H₂S bersifat nonpolar sedangkan H₂O ionik"],
        answer: 0,
        explanation: "<strong>Ikatan hidrogen</strong> terbentuk ketika H terikat langsung pada unsur sangat elektronegatif berukuran kecil (<strong>F, O, atau N</strong>). Gaya tarik antarmolekul H₂O jauh lebih kuat daripada H₂S."
    },
    {
        title: "Urutan titik didih hidrida halogen (HF, HCl, HBr, HI) dari TERENDAH ke TERTINGGI yang tepat adalah...",
        options: ["HCl < HBr < HI < HF", "HF < HCl < HBr < HI", "HI < HBr < HCl < HF", "HCl < HF < HBr < HI"],
        answer: 0,
        explanation: "<strong>HF</strong> tertinggi karena memiliki <strong>ikatan hidrogen</strong>. Untuk HCl → HBr → HI, titik didih naik seiring bertambahnya Mᵣ dan kekuatan <strong>gaya dispersi London</strong>."
    },
    {
        title: "Pasangan molekul berikut yang memiliki ikatan kovalen POLAR, tetapi bentuk molekulnya simetris sehingga bersifat NONPOLAR adalah...",
        options: ["CCl₄ dan CO₂", "NH₃ dan H₂O", "HCl dan SO₂", "CHCl₃ dan PCl₃"],
        answer: 0,
        explanation: "<strong>CCl₄</strong> (tetrahedral) dan <strong>CO₂</strong> (linear) memiliki ikatan polar, namun resultan momen dipolnya = 0 karena simetris tanpa PEB pada atom pusat."
    },
    {
        title: "Kelompok senyawa berikut yang SELURUHNYA hanya mengandung ikatan kovalen adalah...",
        options: ["H₂O, CH₄, NH₃, CO₂", "NaCl, KBr, CaO, MgF₂", "NH₄Cl, Na₂SO₄, KNO₃, KOH", "BaCl₂, HCl, SO₃, PCl₃"],
        answer: 0,
        explanation: "<strong>H₂O, CH₄, NH₃, dan CO₂</strong> tersusun seluruhnya dari atom-atom nonlogam. Pengecoh seperti NH₄Cl dan Na₂SO₄ memiliki ikatan ionik antara kation dan anion poliatomiknya."
    },
    {
        title: "Suatu zat padat X memiliki titik leleh 801 °C, rapuh jika dipukul, dan dapat menghantarkan listrik dalam wujud lelehan maupun larutan. Jenis ikatan zat X adalah...",
        options: ["Ikatan ionik", "Ikatan kovalen nonpolar", "Ikatan logam", "Ikatan kovalen raksasa"],
        answer: 0,
        explanation: "Senyawa <strong>ionik</strong> memiliki titik leleh tinggi, rapuh akibat tolakan ion senama saat kisi bergeser, dan ion-ionnya bergerak bebas saat meleleh atau larut."
    },
    {
        title: "Logam bersifat dapat ditempa (tidak mudah patah saat dipukul) serta merupakan konduktor listrik yang baik karena...",
        options: ["Kation-kation logam dikelilingi oleh lautan elektron valensi yang terdelokalisasi bebas", "Terjadi serah terima elektron antaratom logam", "Pasangan elektron terikat kaku di antara dua inti logam", "Adanya ikatan hidrogen antaratom logam"],
        answer: 0,
        explanation: "Model <strong>lautan elektron</strong> pada ikatan logam memungkinkan lapisan kation bergeser tanpa memutus tarikan elektrostatik."
    },
    {
        title: "Di antara senyawa berikut: CH₄, C₂H₆, C₃H₈, dan C₄H₁₀, manakah yang memiliki titik didih paling tinggi dan mengapa?",
        options: ["C₄H₁₀, karena massa molekul relatif (Mᵣ) dan luas permukaannya paling besar sehingga gaya London paling kuat", "CH₄, karena molekulnya paling kecil dan simetris", "C₂H₆, karena memiliki ikatan hidrogen", "Keempatnya memiliki titik didih yang sama karena sama-sama nonpolar"],
        answer: 0,
        explanation: "Pada sesama senyawa nonpolar (alkana), gaya antarmolekul yang bekerja adalah <strong>gaya dispersi London</strong> yang makin kuat seiring bertambahnya Mᵣ dan panjang rantai karbon."
    },
    {
        title: "Jumlah pasangan elektron ikatan (PEI) dan pasangan elektron bebas (PEB) pada atom pusat molekul PCl₃ (Z P = 15, Z Cl = 17) berturut-turut adalah...",
        options: ["3 PEI dan 1 PEB", "3 PEI dan 0 PEB", "4 PEI dan 0 PEB", "2 PEI dan 2 PEB"],
        answer: 0,
        explanation: "Atom P (Golongan VA) memiliki 5 elektron valensi. Tiga elektron dipakai berikatan dengan 3 atom Cl (<strong>3 PEI</strong>), menyisakan 2 elektron sebagai <strong>1 PEB</strong>."
    }
];

const OSN_BOND_BANK = [
    {
        title: "[Aturan Fajans] Urutan karakter KOVALEN dari yang TERENDAH ke TERTINGGI pada deret halida berikut adalah...",
        options: ["NaCl < MgCl₂ < AlCl₃ < SiCl₄", "SiCl₄ < AlCl₃ < MgCl₂ < NaCl", "AlCl₃ < MgCl₂ < NaCl < SiCl₄", "MgCl₂ < NaCl < AlCl₃ < SiCl₄"],
        answer: 0,
        explanation: "Menurut <strong>Aturan Fajans</strong>, kation dengan muatan tinggi dan jari-jari kecil (Na⁺ → Mg²⁺ → Al³⁺ → Si⁴⁺) memiliki daya polarisasi makin kuat terhadap awan elektron anion Cl⁻, sehingga karakter kovalen naik drastis."
    },
    {
        title: "[Aturan Fajans] Di antara pasangan senyawa perak halida berikut (AgF, AgCl, AgBr, AgI), manakah yang memiliki karakter kovalen paling tinggi dan paling sukar larut dalam air?",
        options: ["AgI (karena anion I⁻ paling besar dan paling mudah terpolarisasi)", "AgF (karena F⁻ paling elektronegatif)", "AgCl (karena ukuran Ag⁺ dan Cl⁻ sama)", "AgBr (karena momen dipolnya nol)"],
        answer: 0,
        explanation: "Anion <strong>I⁻</strong> berukuran paling besar sehingga elektron terluarnya terikat lemah dan sangat mudah terdistorsi (<strong>polarisabilitas tinggi</strong>) oleh kation Ag⁺."
    },
    {
        title: "[Energi Kisi] Urutan besarnya Energi Kisi (Lattice Energy) dari TERKECIL ke TERBESAR untuk kristal ionik NaF, MgO, dan CaO adalah...",
        options: ["NaF < CaO < MgO", "MgO < CaO < NaF", "CaO < MgO < NaF", "NaF < MgO < CaO"],
        answer: 0,
        explanation: "Energi kisi <strong>U ∝ |q₊ · q₋| / (r₊ + r₋)</strong>. MgO dan CaO memiliki hasil kali muatan 2×2 = 4 (jauh lebih besar dari NaF = 1×1 = 1), dan <strong>Mg²⁺ lebih kecil dari Ca²⁺</strong> sehingga U(MgO) > U(CaO) > U(NaF)."
    },
    {
        title: "[Teori Orbital Molekul] Mengapa urutan tingkat energi orbital molekul pada B₂, C₂, dan N₂ menempatkan π₂p LEBIH RENDAH daripada σ₂p, sedangkan pada O₂ dan F₂ justru σ₂p lebih rendah daripada π₂p?",
        options: ["Terjadi s-p mixing karena selisih energi orbital atom 2s dan 2p pada B, C, N relatif kecil", "Oksigen dan Fluorin tidak memiliki orbital 2s", "Orbital π₂p pada O₂ hanya dapat menampung 2 elektron", "N₂ memiliki ikatan ionik parsial"],
        answer: 0,
        explanation: "Pada B, C, N, kedekatan energi orbital 2s dan 2p memicu <strong>s-p mixing</strong> yang mendorong energi orbital σ₂p naik melampaui π₂p. Pada O dan F, muatan inti besar menarik orbital 2s turun jauh sehingga s-p mixing dapat diabaikan."
    },
    {
        title: "[Ikatan Kekurangan Elektron] Pada molekul diborana (B₂H₆), dua jembatan hidrogen B–H–B dikenal sebagai ikatan...",
        options: ["3-pusat 2-elektron (3c-2e / banana bond)", "2-pusat 3-elektron (2c-3e)", "Ikatan hidrogen antarmolekul", "Ikatan ionik antara B³⁺ dan H⁻"],
        answer: 0,
        explanation: "<strong>B₂H₆</strong> hanya memiliki 12 elektron valensi. Empat ikatan B–H terminal memakai 8 elektron, sedangkan 4 elektron sisanya dipakai untuk <strong>dua jembatan B–H–B</strong> (masing-masing 3 atom berbagi 2 elektron = <strong>3c-2e</strong>)."
    },
    {
        title: "[Aturan Bent] Pada molekul CH₂F₂, manakah pernyataan yang benar mengenai sudut ikatan H–C–H dan F–C–F dibandingkan sudut tetrahedral ideal (109,5°)?",
        options: ["Sudut H–C–H > 109,5° dan sudut F–C–F < 109,5°", "Sudut F–C–F > 109,5° dan sudut H–C–H < 109,5°", "Keduanya tepat 109,5°", "Keduanya lebih kecil dari 104,5°"],
        answer: 0,
        explanation: "Menurut <strong>Aturan Bent</strong>, atom pusat mengarahkan orbital hibrida dengan <strong>karakter-p lebih besar</strong> ke substituen yang lebih elektronegatif (F), sehingga ikatan C–F menyempit (< 109,5°) dan ikatan C–H melebar (> 109,5°)."
    },
    {
        title: "[Back-Bonding] Panjang ikatan B–F dalam molekul BF₃ (130 pm) ternyata lebih pendek daripada ikatan tunggal B–F normal (~145 pm) karena...",
        options: ["Terjadi pπ–pπ back-bonding dari pasangan elektron bebas orbital 2p Fluorin ke orbital 2p kosong milik Boron", "Boron memiliki bilangan oksidasi +5", "BF₃ membentuk dimer B₂F₆ di fase gas", "Fluorin menyumbangkan 2 elektron membentuk ikatan ionik"],
        answer: 0,
        explanation: "Atom Boron pada BF₃ memiliki satu orbital 2p kosong yang menerima donasi <strong>pπ–pπ back-bonding</strong> dari PEB atom Fluorin, memberikan karakter ikatan rangkap parsial (orde ikatan ≈ 1,33)."
    },
    {
        title: "[Sudut Ikatan] Urutan kenaikan sudut ikatan pada deret molekul NH₃, PH₃, AsH₃, dan SbH₃ dari TERKECIL ke TERBESAR adalah...",
        options: ["SbH₃ < AsH₃ < PH₃ < NH₃", "NH₃ < PH₃ < AsH₃ < SbH₃", "PH₃ < NH₃ < AsH₃ < SbH₃", "Keempatnya bersudut 107°"],
        answer: 0,
        explanation: "Dari N ke Sb, ukuran atom pusat membesar dan keelektronegatifannya turun sehingga pasangan elektron ikatan makin jauh dari atom pusat, tolakan PEI–PEI melemah, dan ikatan menggunakan orbital p hampir murni (~90°–93° pada PH₃, AsH₃, SbH₃ vs 107° pada NH₃)."
    }
];

function buildPredictBondQuestion() {
    const metals = ELEMENTS_DB.filter(e => [1, 2, 13].includes(e.col) && e.z >= 3 && e.z <= 56 && e.sym !== 'B');
    const nonmetals = ELEMENTS_DB.filter(e => [14, 15, 16, 17].includes(e.col) && e.z <= 53 && !['Si', 'Ge', 'As', 'Sb', 'Te'].includes(e.sym));

    if (Math.random() > 0.45) {
        const m = pickOne(metals);
        const nm = pickOne(nonmetals);
        const valM = m.col === 1 ? 1 : (m.col === 2 ? 2 : 3);
        const valNM = 18 - nm.col;
        const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
        const g = gcd(valM, valNM);
        const subM = valNM / g;
        const subNM = valM / g;
        const formula = `${m.sym}${subM > 1 ? subM : ''}${nm.sym}${subNM > 1 ? subNM : ''}`;
        const wrong1 = `${m.sym}${subNM > 1 ? subNM : ''}${nm.sym}${subM > 1 ? subM : ''}`;

        const opts = shuffleArr([
            `Ikatan Ionik — Rumus ${formula}`,
            `Ikatan Kovalen Nonpolar — Rumus ${formula}`,
            `Ikatan Ionik — Rumus ${wrong1 === formula ? m.sym + '₂' + nm.sym + '₃' : wrong1}`,
            `Ikatan Logam — Rumus ${m.sym}${nm.sym}`
        ]);

        return {
            typeLabel: "PREDIKSI IKATAN & RUMUS SENYAWA",
            title: `Unsur logam <strong>${m.name} (${m.sym}, Gol. ${m.groupA})</strong> bereaksi dengan nonlogam <strong>${nm.name} (${nm.sym}, Gol. ${nm.groupA})</strong>. Jenis ikatan dan rumus senyawa yang terbentuk adalah...`,
            options: opts,
            answer: opts.indexOf(`Ikatan Ionik — Rumus ${formula}`),
            explanation: `<strong>${m.sym}</strong> melepas ${valM}e⁻ menjadi <strong>${m.sym}${valM > 1 ? valM : ''}⁺</strong>, sedangkan <strong>${nm.sym}</strong> menangkap ${valNM}e⁻ menjadi <strong>${nm.sym}${valNM > 1 ? valNM : ''}⁻</strong>. Muatan disilangkan menghasilkan senyawa ionik <strong>${formula}</strong>.`
        };
    } else {
        const nm1 = pickOne(nonmetals);
        let nm2 = pickOne(nonmetals);
        while (nm2.z === nm1.z) nm2 = pickOne(nonmetals);
        const diffEN = Math.abs(nm1.en - nm2.en).toFixed(2);
        const bondType = diffEN > 0.4 ? "Ikatan Kovalen Polar" : "Ikatan Kovalen Nonpolar";

        const opts = shuffleArr([
            `${bondType} (Δχ = ${diffEN})`,
            `${diffEN > 0.4 ? "Ikatan Kovalen Nonpolar" : "Ikatan Kovalen Polar"} (Δχ = ${diffEN})`,
            `Ikatan Ionik Murni (Δχ = ${diffEN})`,
            `Ikatan Logam Terdelokalisasi`
        ]);

        return {
            typeLabel: "KEPOLARAN IKATAN (Δχ)",
            title: `Dua atom nonlogam <strong>${nm1.sym} (χ = ${nm1.en})</strong> dan <strong>${nm2.sym} (χ = ${nm2.en})</strong> membentuk ikatan kovalen. Jenis ikatan antar kedua atom tersebut adalah...`,
            options: opts,
            answer: opts.indexOf(`${bondType} (Δχ = ${diffEN})`),
            explanation: `Selisih keelektronegatifan <strong>Δχ = |${nm1.en} − ${nm2.en}| = ${diffEN}</strong>. Karena keduanya sesama nonlogam dengan Δχ ${diffEN > 0.4 ? '> 0,4' : '≤ 0,4'}, ikatannya tergolong <strong>${bondType}</strong>.`
        };
    }
}

function buildVseprQuestion(isAdv) {
    const pool = isAdv ? VSEPR_DB : VSEPR_DB.filter(v => v.level === 'school');
    const target = drawUniqueItem(`vsepr_${isAdv}`, pool);

    if (isAdv) {
        const correct = `${target.shape} • Hibridisasi ${target.hyb}`;
        const distractors = shuffleArr(pool.filter(v => v.shape !== target.shape)).slice(0, 3).map(d =>
            `${d.shape} • Hibridisasi ${d.hyb}`
        );
        const opts = shuffleArr([correct, ...distractors]);
        return {
            typeLabel: "VSEPR & HIBRIDISASI (OSN)",
            title: `Tentukan geometri molekul dan hibridisasi atom pusat dari spesi <strong>${target.formula}</strong> (notasi domain: ${target.domain}):`,
            options: opts,
            answer: opts.indexOf(correct),
            explanation: `<strong>${target.formula}</strong> memiliki ${target.pei} PEI + ${target.peb} PEB (${target.domain}), sehingga hibridisasinya <strong>${target.hyb}</strong> dengan geometri <strong>${target.shape}</strong> (${target.angle}).<br>${target.note}`
        };
    } else {
        const correct = `${target.shape} — Bersifat ${target.polar}`;
        const others = shuffleArr(pool.filter(v => v.shape !== target.shape)).slice(0, 2);
        const opts = shuffleArr([
            correct,
            `${target.shape} — Bersifat ${target.polar === 'Polar' ? 'Nonpolar' : 'Polar'}`,
            `${others[0].shape} — Bersifat ${others[0].polar}`,
            `${others[1].shape} — Bersifat ${others[1].polar}`
        ]);
        return {
            typeLabel: "GEOMETRI VSEPR & KEPOLARAN",
            title: `Tentukan bentuk molekul dan sifat kepolaran dari senyawa <strong>${target.formula}</strong> (domain: ${target.domain}):`,
            options: opts,
            answer: opts.indexOf(correct),
            explanation: `<strong>${target.formula}</strong> (${target.pei} PEI, ${target.peb} PEB) berbentuk <strong>${target.shape}</strong> (${target.angle}) dan bersifat <strong>${target.polar}</strong>.<br>${target.note}`
        };
    }
}

function buildMotQuestion() {
    const item = drawUniqueItem('mot_deck', MOT_DB);
    const correct = `Orde Ikatan = ${item.bo} • ${item.mag} (${item.unpaired} e⁻ tunggal)`;
    const allBO = ["0", "0,5", "1", "1,5", "2", "2,5", "3"];
    const wrongSet = new Set();
    while (wrongSet.size < 3) {
        const rBo = pickOne(allBO);
        const rMag = pickOne(["Diamagnetik (0 e⁻ tunggal)", "Paramagnetik (1 e⁻ tunggal)", "Paramagnetik (2 e⁻ tunggal)"]);
        const cand = `Orde Ikatan = ${rBo} • ${rMag}`;
        if (cand !== correct) wrongSet.add(cand);
    }
    const opts = shuffleArr([correct, ...Array.from(wrongSet)]);
    return {
        typeLabel: "TEORI ORBITAL MOLEKUL (MOT)",
        title: `Berdasarkan diagram Orbital Molekul (MOT), tentukan <strong>orde ikatan</strong> dan <strong>sifat magnetik</strong> dari spesi <strong>${item.sp}</strong> (total ${item.valE} elektron valensi):`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `Konfigurasi MO <strong>${item.sp}</strong>: ${item.note}`
    };
}

function generateBondQuestion() {
    answeredBondQ = false;
    document.getElementById('bond-exp-box').classList.add('hidden');
    document.getElementById('bond-extra-data').innerHTML = '';

    const mode = document.getElementById('bond-quiz-mode').value;
    let chosen = mode;
    if (mode === 'mixed') {
        chosen = bondStoichTrack === 'school'
            ? pickOne(['predict_bond', 'vsepr', 'concept'])
            : pickOne(['mot', 'vsepr_adv', 'fajans', 'predict_bond']);
    }

    let q = null;
    if (chosen === 'predict_bond') {
        q = buildPredictBondQuestion();
    } else if (chosen === 'vsepr') {
        q = buildVseprQuestion(false);
    } else if (chosen === 'vsepr_adv') {
        q = buildVseprQuestion(true);
    } else if (chosen === 'mot') {
        q = buildMotQuestion();
    } else if (chosen === 'fajans') {
        const raw = drawUniqueItem('osn_bond_deck', OSN_BOND_BANK);
        const cStr = raw.options[raw.answer];
        const sh = shuffleArr(raw.options);
        q = { typeLabel: "FAJANS, ENERGI KISI & IKATAN OSN", title: raw.title, options: sh, answer: sh.indexOf(cStr), explanation: raw.explanation };
    } else {
        const raw = drawUniqueItem('school_bond_deck', SCHOOL_BOND_BANK);
        const cStr = raw.options[raw.answer];
        const sh = shuffleArr(raw.options);
        q = { typeLabel: "KONSEP IKATAN & GAYA ANTARMOLEKUL", title: raw.title, options: sh, answer: sh.indexOf(cStr), explanation: raw.explanation };
    }

    currentBondQ = q;
    document.getElementById('bond-track-badge').innerText = bondStoichTrack === 'school' ? "🏫 IKATAN KIMIA (SMA)" : "🏆 IKATAN KIMIA (OSN)";
    document.getElementById('bond-type-badge').innerText = q.typeLabel;
    document.getElementById('bond-q-title').innerHTML = q.title;

    const grid = document.getElementById('bond-options-grid');
    grid.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];
    q.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span class="opt-key">${letters[idx]}</span><span>${opt}</span>`;
        btn.onclick = () => submitBondAnswer(idx);
        grid.appendChild(btn);
    });
}

function submitBondAnswer(idx) {
    if (answeredBondQ || !currentBondQ) return;
    answeredBondQ = true;

    const st = bondStatsByTrack[bondStoichTrack];
    st.total++;
    const btns = document.querySelectorAll('#bond-options-grid .option-btn');
    btns.forEach(b => b.disabled = true);

    const expBox = document.getElementById('bond-exp-box');
    const expStatus = document.getElementById('bond-exp-status');

    if (idx === currentBondQ.answer) {
        btns[idx].classList.add('correct');
        st.score += 100 + st.streak * 15;
        st.streak++;
        st.correct++;
        expBox.className = 'explanation-box';
        expStatus.innerText = "✓ Benar! (+100 Poin + Bonus Streak)";
    } else {
        btns[idx].classList.add('wrong');
        btns[currentBondQ.answer].classList.add('correct');
        st.streak = 0;
        expBox.className = 'explanation-box wrong-exp';
        expStatus.innerText = "✗ Kurang Tepat — Simak Pembahasan:";
    }

    document.getElementById('bond-exp-text').innerHTML = currentBondQ.explanation;
    updateBondScoreUI();
}

function updateBondScoreUI() {
    const st = bondStatsByTrack[bondStoichTrack];
    document.getElementById('bond-score-val').innerText = st.score;
    document.getElementById('bond-streak-val').innerText = `${st.streak} 🔥`;
    document.getElementById('bond-total-val').innerText = st.total;
    document.getElementById('bond-acc-val').innerText = st.total > 0 ? `${Math.round((st.correct / st.total) * 100)}%` : "0%";
}

function renderBondLab() {
    document.getElementById('bond-lab-content').innerHTML = `
        <h3>Kalkulator Δχ & Orde Ikatan Orbital Molekul (MOT)</h3>
        <div class="calc-grid">
            <div class="setting-group"><label>Keelektronegatifan Atom A (χ₁)</label><input type="number" step="0.01" id="en1-in" class="calc-input" value="2.20" oninput="calcDeltaEN()"></div>
            <div class="setting-group"><label>Keelektronegatifan Atom B (χ₂)</label><input type="number" step="0.01" id="en2-in" class="calc-input" value="3.16" oninput="calcDeltaEN()"></div>
            <div class="setting-group"><label>Elektron Ikatan (MOT)</label><input type="number" id="mot-b-in" class="calc-input" value="8" oninput="calcBondOrder()"></div>
            <div class="setting-group"><label>Elektron Anti-Ikatan (MOT)</label><input type="number" id="mot-a-in" class="calc-input" value="4" oninput="calcBondOrder()"></div>
        </div>
        <div id="en-calc-out" class="calc-result">Selisih Δχ = <strong>0,96</strong> → <strong>Ikatan Kovalen Polar</strong> | Orde Ikatan MOT = <strong>2,0</strong> (Ikatan Rangkap Dua).</div>

        <h4>Tabel Ringkas Geometri VSEPR & Hibridisasi:</h4>
        <table class="ie-table">
            <thead><tr><th>Domain</th><th>PEI</th><th>PEB</th><th>Hibridisasi</th><th>Geometri</th><th>Sudut</th><th>Contoh</th></tr></thead>
            <tbody>
                <tr><td>AX₂</td><td>2</td><td>0</td><td>sp</td><td>Linear</td><td>180°</td><td>BeCl₂, CO₂</td></tr>
                <tr><td>AX₃</td><td>3</td><td>0</td><td>sp²</td><td>Trigonal Planar</td><td>120°</td><td>BF₃, SO₃</td></tr>
                <tr><td>AX₂E</td><td>2</td><td>1</td><td>sp²</td><td>Bentuk V</td><td>&lt;120°</td><td>SO₂, O₃</td></tr>
                <tr><td>AX₄</td><td>4</td><td>0</td><td>sp³</td><td>Tetrahedral</td><td>109,5°</td><td>CH₄, CCl₄</td></tr>
                <tr><td>AX₃E</td><td>3</td><td>1</td><td>sp³</td><td>Piramida Trigonal</td><td>107°</td><td>NH₃, PCl₃</td></tr>
                <tr><td>AX₂E₂</td><td>2</td><td>2</td><td>sp³</td><td>Bentuk V</td><td>104,5°</td><td>H₂O, OF₂</td></tr>
                <tr><td>AX₅</td><td>5</td><td>0</td><td>sp³d</td><td>Bipiramida Trigonal</td><td>90° &amp; 120°</td><td>PCl₅</td></tr>
                <tr><td>AX₄E</td><td>4</td><td>1</td><td>sp³d</td><td>Jungkat-Jungkit</td><td>&lt;90° &amp; &lt;120°</td><td>SF₄</td></tr>
                <tr><td>AX₃E₂</td><td>3</td><td>2</td><td>sp³d</td><td>Bentuk T</td><td>&lt;90°</td><td>ClF₃</td></tr>
                <tr><td>AX₂E₃</td><td>2</td><td>3</td><td>sp³d</td><td>Linear</td><td>180°</td><td>XeF₂, I₃⁻</td></tr>
                <tr><td>AX₆</td><td>6</td><td>0</td><td>sp³d²</td><td>Oktahedral</td><td>90°</td><td>SF₆</td></tr>
                <tr><td>AX₅E</td><td>5</td><td>1</td><td>sp³d²</td><td>Piramida Segiempat</td><td>&lt;90°</td><td>BrF₅, XeOF₄</td></tr>
                <tr><td>AX₄E₂</td><td>4</td><td>2</td><td>sp³d²</td><td>Segiempat Planar</td><td>90°</td><td>XeF₄, ICl₄⁻</td></tr>
            </tbody>
        </table>
    `;
}

function calcDeltaEN() {
    const e1 = parseFloat(document.getElementById('en1-in').value) || 0;
    const e2 = parseFloat(document.getElementById('en2-in').value) || 0;
    const d = Math.abs(e1 - e2);
    let label = "Ikatan Kovalen Nonpolar";
    if (d > 1.7) label = "Sangat Polar / Cenderung Ionik (jika logam–nonlogam)";
    else if (d > 0.4) label = "Ikatan Kovalen Polar";
    const b = parseFloat(document.getElementById('mot-b-in').value) || 0;
    const a = parseFloat(document.getElementById('mot-a-in').value) || 0;
    const bo = 0.5 * (b - a);
    document.getElementById('en-calc-out').innerHTML = `Selisih Δχ = <strong>${fmtNum(d, 2)}</strong> → <strong>${label}</strong> | Orde Ikatan MOT = <strong>${fmtNum(bo, 1)}</strong>.`;
}

function calcBondOrder() {
    calcDeltaEN();
}

// =========================================================================
// BAGIAN B: GENERATOR HITUNGAN STOIKIOMETRI (SEKOLAH & OSN)
// =========================================================================

// --- GENERATOR MODE SEKOLAH ---
function buildSchoolMolBasic() {
    const subs = [
        { name: "CaCO₃", mr: 100, arText: "Ca=40, C=12, O=16" },
        { name: "NaOH", mr: 40, arText: "Na=23, O=16, H=1" },
        { name: "H₂SO₄", mr: 98, arText: "H=1, S=32, O=16" },
        { name: "CO(NH₂)₂ (Urea)", mr: 60, arText: "C=12, O=16, N=14, H=1" },
        { name: "C₆H₁₂O₆ (Glukosa)", mr: 180, arText: "C=12, H=1, O=16" },
        { name: "CO₂", mr: 44, arText: "C=12, O=16" }
    ];
    const s = pickOne(subs);
    const mol = pickOne([0.1, 0.2, 0.25, 0.4, 0.5, 1.5, 2.0]);
    const mass = mol * s.mr;
    const volSTP = mol * 22.4;

    if (s.name === "CO₂" && Math.random() > 0.4) {
        const correct = `${fmtNum(volSTP, 2)} liter`;
        const opts = shuffleArr([correct, `${fmtNum(mol * 24, 2)} liter`, `${fmtNum(volSTP * 2, 2)} liter`, `${fmtNum(volSTP / 2, 2)} liter`]);
        return {
            typeLabel: "KONVERSI MOL ↔ VOLUME STP",
            arInfo: `Diketahui: Aᵣ ${s.arText} | Vₘ (STP) = 22,4 L/mol`,
            title: `Sebanyak <strong>${fmtNum(mass, 1)} gram</strong> gas CO₂ diukur pada keadaan standar (STP: 0 °C, 1 atm). Volume gas tersebut adalah...`,
            options: opts,
            answer: opts.indexOf(correct),
            explanation: `1. Mᵣ CO₂ = 44 g/mol.<br>2. n = ${fmtNum(mass, 1)} / 44 = <strong>${fmtNum(mol, 2)} mol</strong>.<br>3. V_STP = ${fmtNum(mol, 2)} × 22,4 = <strong>${correct}</strong>.`
        };
    } else {
        const correct = `${fmtNum(mass, 1)} gram`;
        const opts = shuffleArr([correct, `${fmtNum(mass * 2, 1)} gram`, `${fmtNum(s.mr / mol, 1)} gram`, `${fmtNum(mass / 2, 1)} gram`]);
        return {
            typeLabel: "KONVERSI MOL ↔ MASSA",
            arInfo: `Diketahui: Aᵣ ${s.arText}`,
            title: `Berapakah massa dari <strong>${fmtNum(mol, 2)} mol</strong> senyawa <strong>${s.name}</strong>?`,
            options: opts,
            answer: opts.indexOf(correct),
            explanation: `1. Mᵣ ${s.name} = <strong>${s.mr} g/mol</strong>.<br>2. Massa = n × Mᵣ = ${fmtNum(mol, 2)} × ${s.mr} = <strong>${correct}</strong>.`
        };
    }
}

function buildSchoolPercentComp() {
    const items = [
        { name: "Urea, CO(NH₂)₂", mr: 60, el: "Nitrogen (N)", elMass: 28, arText: "C=12, O=16, N=14, H=1" },
        { name: "Kalsium karbonat, CaCO₃", mr: 100, el: "Kalsium (Ca)", elMass: 40, arText: "Ca=40, C=12, O=16" },
        { name: "Amonium sulfat, (NH₄)₂SO₄", mr: 132, el: "Nitrogen (N)", elMass: 28, arText: "N=14, H=1, S=32, O=16" },
        { name: "Magnesium oksida, MgO", mr: 40, el: "Magnesium (Mg)", elMass: 24, arText: "Mg=24, O=16" },
        { name: "Besi(III) oksida, Fe₂O₃", mr: 160, el: "Besi (Fe)", elMass: 112, arText: "Fe=56, O=16" }
    ];
    const it = pickOne(items);
    const pct = (it.elMass / it.mr) * 100;
    const correct = `${fmtNum(pct, 2)}%`;
    const opts = shuffleArr([correct, `${fmtNum((it.elMass / 2) / it.mr * 100, 2)}%`, `${fmtNum(100 - pct, 2)}%`, `${fmtNum(pct * 1.25, 2)}%`]);
    return {
        typeLabel: "KADAR UNSUR DALAM SENYAWA",
        arInfo: `Diketahui: Aᵣ ${it.arText}`,
        title: `Persentase massa unsur <strong>${it.el}</strong> di dalam senyawa murni <strong>${it.name}</strong> adalah...`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `Kadar (%) = (Massa ${it.el} / Mᵣ ${it.name}) × 100% = (${it.elMass} / ${it.mr}) × 100% = <strong>${correct}</strong>.`
    };
}

function buildSchoolEmpirical() {
    const cases = [
        { pC: 40, pH: 6.67, pO: 53.33, re: "CH₂O", mrRE: 30, mult: pickOne([2, 3, 6]), arText: "C=12, H=1, O=16" },
        { pC: 80, pH: 20, pO: 0, re: "CH₃", mrRE: 15, mult: 2, arText: "C=12, H=1" },
        { pC: 85.7, pH: 14.3, pO: 0, re: "CH₂", mrRE: 14, mult: pickOne([2, 3, 4]), arText: "C=12, H=1" }
    ];
    const c = pickOne(cases);
    const mrTotal = c.mrRE * c.mult;
    const rmMap = {
        "CH₂O_2": "C₂H₄O₂", "CH₂O_3": "C₃H₆O₃", "CH₂O_6": "C₆H₁₂O₆",
        "CH₃_2": "C₂H₆", "CH₂_2": "C₂H₄", "CH₂_3": "C₃H₆", "CH₂_4": "C₄H₈"
    };
    const rm = rmMap[`${c.re}_${c.mult}`];
    const compStr = c.pO > 0 ? `<strong>${c.pC}% C</strong>, <strong>${c.pH}% H</strong>, dan <strong>${c.pO}% O</strong>` : `<strong>${c.pC}% C</strong> dan <strong>${c.pH}% H</strong>`;
    const correct = `RE = ${c.re} | RM = ${rm}`;
    const opts = shuffleArr([correct, `RE = ${c.re} | RM = ${c.re}`, `RE = ${rm} | RM = ${c.re}`, `RE = C₂H₂O | RM = C₄H₄O₂`]);

    return {
        typeLabel: "RUMUS EMPIRIS & RUMUS MOLEKUL",
        arInfo: `Diketahui: Aᵣ ${c.arText}`,
        title: `Senyawa karbon mengandung ${compStr} dengan Mᵣ = <strong>${mrTotal}</strong>. Tentukan Rumus Empiris (RE) dan Rumus Molekul (RM):`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `Perbandingan mol unsur menghasilkan RE = <strong>${c.re}</strong> (Mᵣ = ${c.mrRE}). Faktor n = ${mrTotal} / ${c.mrRE} = ${c.mult} → RM = <strong>${rm}</strong>.`
    };
}

function buildSchoolLimiting() {
    const molMg = pickOne([0.1, 0.2, 0.3, 0.4]);
    const molHCl = pickOne([0.2, 0.3, 0.4, 0.5, 0.6]);
    const massMg = molMg * 24;
    const ratioMg = molMg / 1;
    const ratioHCl = molHCl / 2;
    const limiting = ratioHCl < ratioMg ? "HCl" : "Mg";
    const molH2 = Math.min(ratioMg, ratioHCl);
    const volH2 = molH2 * 22.4;

    const correct = `Pembatas: ${limiting} | Volume H₂ = ${fmtNum(volH2, 2)} L`;
    const opts = shuffleArr([
        correct,
        `Pembatas: ${limiting === 'HCl' ? 'Mg' : 'HCl'} | Volume H₂ = ${fmtNum(Math.max(ratioMg, ratioHCl) * 22.4, 2)} L`,
        `Pembatas: ${limiting} | Volume H₂ = ${fmtNum(volH2 * 2, 2)} L`,
        `Keduanya habis | Volume H₂ = ${fmtNum((molMg + molHCl) * 22.4, 2)} L`
    ]);

    return {
        typeLabel: "PEREAKSI PEMBATAS",
        arInfo: "Diketahui: Aᵣ Mg = 24 | Vₘ (STP) = 22,4 L/mol",
        title: `Sebanyak <strong>${fmtNum(massMg, 1)} g</strong> Mg direaksikan dengan <strong>${fmtNum(molHCl, 1)} mol</strong> HCl:<br><code>Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)</code><br>Tentukan pereaksi pembatas dan volume gas H₂ (STP):`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `n(Mg) = ${fmtNum(molMg, 2)} mol (÷1 = ${fmtNum(ratioMg, 2)}); n(HCl) = ${fmtNum(molHCl, 2)} mol (÷2 = ${fmtNum(ratioHCl, 2)}). Hasil bagi terkecil menentukan pembatas: <strong>${limiting}</strong> → V(H₂) = ${fmtNum(molH2, 2)} × 22,4 = <strong>${fmtNum(volH2, 2)} L</strong>.`
    };
}

function buildSchoolMolarityMix() {
    if (Math.random() > 0.45) {
        const v1 = pickOne([100, 150, 200]);
        const m1 = pickOne([0.2, 0.4, 0.5]);
        const v2 = pickOne([100, 200, 300]);
        const m2 = pickOne([0.1, 0.3, 0.6]);
        const mCamp = (v1 * m1 + v2 * m2) / (v1 + v2);
        const correct = `${fmtNum(mCamp, 3)} M`;
        const opts = shuffleArr([correct, `${fmtNum((m1 + m2) / 2, 3)} M`, `${fmtNum(m1 + m2, 3)} M`, `${fmtNum((v1 * m1 + v2 * m2) / 1000, 3)} M`]);
        return {
            typeLabel: "PENCAMPURAN LARUTAN",
            arInfo: "Rumus: M_camp = (V₁·M₁ + V₂·M₂) / (V₁ + V₂)",
            title: `Sebanyak <strong>${v1} mL</strong> H₂SO₄ <strong>${fmtNum(m1, 1)} M</strong> dicampurkan dengan <strong>${v2} mL</strong> H₂SO₄ <strong>${fmtNum(m2, 1)} M</strong>. Molaritas campurannya adalah...`,
            options: opts,
            answer: opts.indexOf(correct),
            explanation: `M_camp = (${v1}×${fmtNum(m1, 1)} + ${v2}×${fmtNum(m2, 1)}) / (${v1} + ${v2}) = <strong>${correct}</strong>.`
        };
    } else {
        const v1 = pickOne([50, 100, 200]);
        const m1 = pickOne([0.6, 0.8, 1.0]);
        const vAir = pickOne([100, 150, 300]);
        const v2 = v1 + vAir;
        const m2 = (v1 * m1) / v2;
        const correct = `${fmtNum(m2, 3)} M`;
        const opts = shuffleArr([correct, `${fmtNum((v1 * m1) / vAir, 3)} M`, `${fmtNum(m1 / 2, 3)} M`, `${fmtNum((v2 * m1) / v1, 3)} M`]);
        return {
            typeLabel: "PENGENCERAN LARUTAN",
            arInfo: "Rumus: V₁ · M₁ = V₂ · M₂",
            title: `Sebanyak <strong>${v1} mL</strong> HCl <strong>${fmtNum(m1, 1)} M</strong> diencerkan dengan menambahkan <strong>${vAir} mL</strong> air. Konsentrasi akhir larutan adalah...`,
            options: opts,
            answer: opts.indexOf(correct),
            explanation: `V₂ = ${v1} + ${vAir} = ${v2} mL. Maka M₂ = (${v1} × ${fmtNum(m1, 1)}) / ${v2} = <strong>${correct}</strong>.`
        };
    }
}

// --- GENERATOR MODE OLIMPIADE / OSN ---
function buildOsnIdealGas() {
    const gases = [
        { formula: "SO₂", mr: 64 }, { formula: "CO₂", mr: 44 }, { formula: "C₃H₈", mr: 44 },
        { formula: "NO₂", mr: 46 }, { formula: "C₂H₆", mr: 30 }, { formula: "O₃", mr: 48 }
    ];
    const g = pickOne(gases);
    const tempC = pickOne([27, 77, 127]);
    const tempK = tempC + 273;
    const press = pickOne([1.5, 2.0, 2.5, 3.0]);
    const R = 0.082;
    const density = (press * g.mr) / (R * tempK);

    const correct = `${fmtNum(density, 2)} g/L`;
    const opts = shuffleArr([
        correct,
        `${fmtNum((press * g.mr) / (R * tempC), 2)} g/L`,
        `${fmtNum(density * 2, 2)} g/L`,
        `${fmtNum(density / 2, 2)} g/L`
    ]);

    return {
        typeLabel: "GAS IDEAL & MASSA JENIS GAS (OSN)",
        arInfo: "R = 0,082 L·atm·mol⁻¹·K⁻¹ | Aᵣ C=12, H=1, N=14, O=16, S=32",
        title: `Hitung massa jenis (densitas, dalam g/L) gas <strong>${g.formula}</strong> pada suhu <strong>${tempC} °C</strong> dan tekanan <strong>${fmtNum(press, 1)} atm</strong>:`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `Gunakan persamaan <strong>ρ = (P · Mᵣ) / (R · T)</strong> dengan T = ${tempC} + 273 = ${tempK} K dan Mᵣ = ${g.mr}:<br>ρ = (${fmtNum(press, 1)} × ${g.mr}) / (0,082 × ${tempK}) = <strong>${correct}</strong>.`
    };
}

function buildOsnHydrateCombustion() {
    const hydrates = [
        { salt: "CuSO₄", mrSalt: 160, x: 5, name: "Tembaga(II) sulfat hidrat" },
        { salt: "Na₂CO₃", mrSalt: 106, x: 10, name: "Natrium karbonat hidrat" },
        { salt: "BaCl₂", mrSalt: 208, x: 2, name: "Barium klorida hidrat" },
        { salt: "MgSO₄", mrSalt: 120, x: 7, name: "Magnesium sulfat hidrat" },
        { salt: "CaCl₂", mrSalt: 111, x: 6, name: "Kalsium klorida hidrat" }
    ];
    const h = pickOne(hydrates);
    const mult = pickOne([0.05, 0.1, 0.2]);
    const massSalt = mult * h.mrSalt;
    const massWater = mult * h.x * 18;
    const massTotal = massSalt + massWater;

    const correct = `${h.salt}·${h.x}H₂O`;
    const opts = shuffleArr([
        correct,
        `${h.salt}·${h.x + 2}H₂O`,
        `${h.salt}·${Math.max(1, h.x - 2)}H₂O`,
        `${h.salt}·H₂O`
    ]);

    return {
        typeLabel: "SENYAWA HIDRAT (OSN)",
        arInfo: `Mᵣ ${h.salt} = ${h.mrSalt} | Mᵣ H₂O = 18`,
        title: `Pemanasan <strong>${fmtNum(massTotal, 2)} gram</strong> kristal ${h.name} (${h.salt}·xH₂O) hingga semua air kristalnya menguap menyisakan <strong>${fmtNum(massSalt, 2)} gram</strong> padatan anhidrat. Rumus kristal hidrat tersebut adalah...`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `1. Massa H₂O menguap = ${fmtNum(massTotal, 2)} − ${fmtNum(massSalt, 2)} = <strong>${fmtNum(massWater, 2)} g</strong> (${fmtNum(mult * h.x, 2)} mol).<br>2. Mol ${h.salt} = ${fmtNum(massSalt, 2)} / ${h.mrSalt} = <strong>${fmtNum(mult, 2)} mol</strong>.<br>3. Perbandingan x = mol H₂O / mol ${h.salt} = <strong>${h.x}</strong> → <strong>${correct}</strong>.`
    };
}

function buildOsnPercentYield() {
    const molN2 = pickOne([0.5, 1.0, 1.5]);
    const molH2 = pickOne([1.2, 2.4, 3.0]);
    const yieldPct = pickOne([60, 75, 80]);

    const molNH3Theo = Math.min(molN2 * 2, (molH2 / 3) * 2);
    const massNH3Theo = molNH3Theo * 17;
    const massActual = massNH3Theo * (yieldPct / 100);

    const correct = `${fmtNum(massActual, 2)} gram`;
    const opts = shuffleArr([
        correct,
        `${fmtNum(massNH3Theo, 2)} gram`,
        `${fmtNum(massActual * 1.5, 2)} gram`,
        `${fmtNum(massNH3Theo / (yieldPct / 100), 2)} gram`
    ]);

    return {
        typeLabel: "PEREAKSI PEMBATAS & RENDEMEN (OSN)",
        arInfo: "Aᵣ N = 14, H = 1 (Mᵣ NH₃ = 17)",
        title: `Dalam proses Haber-Bosch, <strong>${fmtNum(molN2, 1)} mol N₂</strong> direaksikan dengan <strong>${fmtNum(molH2, 1)} mol H₂</strong>:<br><code>N₂(g) + 3H₂(g) → 2NH₃(g)</code><br>Jika rendemen (percent yield) reaksi adalah <strong>${yieldPct}%</strong>, massa NH₃ nyata yang diperoleh adalah...`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `1. Hasil teoritis maksimum NH₃ dari pereaksi pembatas = <strong>${fmtNum(molNH3Theo, 2)} mol</strong> = ${fmtNum(massNH3Theo, 2)} g.<br>2. Massa nyata = ${yieldPct}% × ${fmtNum(massNH3Theo, 2)} g = <strong>${correct}</strong>.`
    };
}

function buildOsnTitrationRedox() {
    // Titrasi Redoks KMnO4 + Fe2+ dalam suasana asam: MnO4- + 5Fe2+ + 8H+ -> Mn2+ + 5Fe3+ + 4H2O
    const vFe = pickOne([20, 25, 50]);
    const mFe = pickOne([0.1, 0.2, 0.25]);
    const mMn = pickOne([0.02, 0.04, 0.05]);
    const mmolFe = vFe * mFe;
    const mmolMn = mmolFe / 5;
    const vMn = mmolMn / mMn;

    const correct = `${fmtNum(vMn, 2)} mL`;
    const opts = shuffleArr([
        correct,
        `${fmtNum(vMn * 5, 2)} mL`,
        `${fmtNum(vMn / 5, 2)} mL`,
        `${fmtNum(vMn * 2, 2)} mL`
    ]);

    return {
        typeLabel: "STOIKIOMETRI TITRASI REDOKS (OSN)",
        arInfo: "Setengah reaksi: MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O | Fe²⁺ → Fe³⁺ + e⁻",
        title: `Sebanyak <strong>${vFe} mL</strong> larutan FeSO₄ <strong>${fmtNum(mFe, 2)} M</strong> dititrasi dalam suasana asam dengan larutan KMnO₄ <strong>${fmtNum(mMn, 2)} M</strong> hingga titik ekivalen. Volume KMnO₄ yang diperlukan adalah...`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `1. Reaksi setara: <strong>MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O</strong> (1 mol MnO₄⁻ setara 5 mol Fe²⁺).<br>2. mmol Fe²⁺ = ${vFe} × ${fmtNum(mFe, 2)} = ${fmtNum(mmolFe, 2)} mmol → mmol KMnO₄ = ${fmtNum(mmolFe, 2)} / 5 = ${fmtNum(mmolMn, 2)} mmol.<br>3. V(KMnO₄) = ${fmtNum(mmolMn, 2)} / ${fmtNum(mMn, 2)} = <strong>${correct}</strong>.`
    };
}

function buildOsnMixtureCalc() {
    // Campuran Mg (Ar=24, val=2) + Al (Ar=27, val=3) dengan HCl berlebih menghasilkan H2
    const molMg = pickOne([0.05, 0.1, 0.15]);
    const molAl = pickOne([0.04, 0.08, 0.1]);
    const massTotal = molMg * 24 + molAl * 27;
    const molH2 = molMg * 1.0 + molAl * 1.5;
    const volH2 = molH2 * 22.4;
    const pctMg = ((molMg * 24) / massTotal) * 100;

    const correct = `${fmtNum(pctMg, 1)}% Mg dan ${fmtNum(100 - pctMg, 1)}% Al`;
    const opts = shuffleArr([
        correct,
        `${fmtNum(100 - pctMg, 1)}% Mg dan ${fmtNum(pctMg, 1)}% Al`,
        `50,0% Mg dan 50,0% Al`,
        `${fmtNum(pctMg / 2, 1)}% Mg dan ${fmtNum(100 - pctMg / 2, 1)}% Al`
    ]);

    return {
        typeLabel: "ANALISIS CAMPURAN LOGAM (OSN)",
        arInfo: "Aᵣ Mg = 24, Al = 27 | Vₘ (STP) = 22,4 L/mol",
        title: `Sebanyak <strong>${fmtNum(massTotal, 2)} gram</strong> campuran serbuk Mg dan Al dilarutkan sempurna dalam HCl berlebih dan menghasilkan <strong>${fmtNum(volH2, 3)} liter</strong> gas H₂ (STP). Persentase massa Mg dan Al dalam campuran tersebut adalah...`,
        options: opts,
        answer: opts.indexOf(correct),
        explanation: `Misal n(Mg) = x mol dan n(Al) = y mol:<br>• 24x + 27y = ${fmtNum(massTotal, 2)} g<br>• x + 1,5y = ${fmtNum(volH2, 3)} / 22,4 = ${fmtNum(molH2, 3)} mol H₂<br>Diperoleh x = ${fmtNum(molMg, 2)} mol Mg (${fmtNum(molMg * 24, 2)} g) dan y = ${fmtNum(molAl, 2)} mol Al (${fmtNum(molAl * 27, 2)} g) → <strong>${correct}</strong>.`
    };
}

function generateStoichQuestion() {
    answeredStoichQ = false;
    document.getElementById('stoich-exp-box').classList.add('hidden');
    document.getElementById('stoich-extra-data').innerHTML = '';

    const mode = document.getElementById('stoich-quiz-mode').value;
    let chosen = mode;
    if (mode === 'mixed') {
        chosen = bondStoichTrack === 'school'
            ? pickOne(['mol_basic', 'percent_comp', 'empirical_basic', 'limiting_basic', 'molarity_mix'])
            : pickOne(['ideal_gas', 'hydrate_comb', 'percent_yield', 'titration_redox', 'mixture_calc']);
    }

    let q = null;
    if (chosen === 'mol_basic') q = buildSchoolMolBasic();
    else if (chosen === 'percent_comp') q = buildSchoolPercentComp();
    else if (chosen === 'empirical_basic') q = buildSchoolEmpirical();
    else if (chosen === 'limiting_basic') q = buildSchoolLimiting();
    else if (chosen === 'molarity_mix') q = buildSchoolMolarityMix();
    else if (chosen === 'ideal_gas') q = buildOsnIdealGas();
    else if (chosen === 'hydrate_comb') q = buildOsnHydrateCombustion();
    else if (chosen === 'percent_yield') q = buildOsnPercentYield();
    else if (chosen === 'titration_redox') q = buildOsnTitrationRedox();
    else q = buildOsnMixtureCalc();

    currentStoichQ = q;
    document.getElementById('stoich-track-badge').innerText = bondStoichTrack === 'school' ? "🏫 STOIKIOMETRI (SMA)" : "🏆 STOIKIOMETRI (OSN)";
    document.getElementById('stoich-type-badge').innerText = q.typeLabel;
    document.getElementById('stoich-ar-strip').innerText = q.arInfo;
    document.getElementById('stoich-q-title').innerHTML = q.title;

    const grid = document.getElementById('stoich-options-grid');
    grid.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];
    q.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span class="opt-key">${letters[idx]}</span><span>${opt}</span>`;
        btn.onclick = () => submitStoichAnswer(idx);
        grid.appendChild(btn);
    });
}

function submitStoichAnswer(idx) {
    if (answeredStoichQ || !currentStoichQ) return;
    answeredStoichQ = true;

    const st = stoichStatsByTrack[bondStoichTrack];
    st.total++;
    const btns = document.querySelectorAll('#stoich-options-grid .option-btn');
    btns.forEach(b => b.disabled = true);

    const expBox = document.getElementById('stoich-exp-box');
    const expStatus = document.getElementById('stoich-exp-status');

    if (idx === currentStoichQ.answer) {
        btns[idx].classList.add('correct');
        st.score += 100 + st.streak * 15;
        st.streak++;
        st.correct++;
        expBox.className = 'explanation-box';
        expStatus.innerText = "✓ Perhitungan Tepat! (+100 Poin + Bonus Streak)";
    } else {
        btns[idx].classList.add('wrong');
        btns[currentStoichQ.answer].classList.add('correct');
        st.streak = 0;
        expBox.className = 'explanation-box wrong-exp';
        expStatus.innerText = "✗ Kurang Tepat — Ikuti Langkah Penyelesaian:";
    }

    document.getElementById('stoich-exp-text').innerHTML = currentStoichQ.explanation;
    updateStoichScoreUI();
}

function updateStoichScoreUI() {
    const st = stoichStatsByTrack[bondStoichTrack];
    document.getElementById('stoich-score-val').innerText = st.score;
    document.getElementById('stoich-streak-val').innerText = `${st.streak} 🔥`;
    document.getElementById('stoich-total-val').innerText = st.total;
    document.getElementById('stoich-acc-val').innerText = st.total > 0 ? `${Math.round((st.correct / st.total) * 100)}%` : "0%";
}

function renderStoichLab() {
    document.getElementById('stoich-lab-content').innerHTML = `
        <h3>Kalkulator Jembatan Mol & Gas Ideal (PV = nRT)</h3>
        <div class="calc-grid">
            <div class="setting-group"><label>Massa Zat (gram)</label><input type="number" step="any" id="sc-mass" class="calc-input" value="11" oninput="calcStoichLab()"></div>
            <div class="setting-group"><label>Mᵣ atau Aᵣ Zat (g/mol)</label><input type="number" step="any" id="sc-mr" class="calc-input" value="44" oninput="calcStoichLab()"></div>
            <div class="setting-group"><label>Suhu Gas (°C)</label><input type="number" step="any" id="sc-temp" class="calc-input" value="27" oninput="calcStoichLab()"></div>
            <div class="setting-group"><label>Tekanan Gas (atm)</label><input type="number" step="any" id="sc-press" class="calc-input" value="1" oninput="calcStoichLab()"></div>
        </div>
        <div id="sc-mol-out" class="calc-result">
            • Jumlah Mol (n) = <strong>0,2500 mol</strong> | Partikel = <strong>1,505 × 10²³</strong><br>
            • Volume STP (0 °C, 1 atm) = <strong>5,60 L</strong> | Volume RTP (25 °C, 1 atm) = <strong>6,00 L</strong><br>
            • Volume Gas Ideal (27 °C; 1 atm) = <strong>6,15 L</strong>
        </div>
    `;
}

function calcStoichLab() {
    const m = parseFloat(document.getElementById('sc-mass').value) || 0;
    const mr = parseFloat(document.getElementById('sc-mr').value) || 1;
    const tC = parseFloat(document.getElementById('sc-temp').value) || 0;
    const p = parseFloat(document.getElementById('sc-press').value) || 1;

    const n = m / mr;
    const vStp = n * 22.4;
    const vRtp = n * 24.0;
    const vIdeal = (n * 0.082 * (tC + 273)) / p;
    const part = (n * 6.02).toFixed(3).replace('.', ',');

    document.getElementById('sc-mol-out').innerHTML = `
        • Jumlah Mol (n) = <strong>${fmtNum(n, 4)} mol</strong> | Partikel = <strong>${part} × 10²³</strong><br>
        • Volume STP (0 °C, 1 atm) = <strong>${fmtNum(vStp, 2)} L</strong> | Volume RTP (25 °C, 1 atm) = <strong>${fmtNum(vRtp, 2)} L</strong><br>
        • Volume Gas Ideal (${fmtNum(tC, 1)} °C; ${fmtNum(p, 2)} atm) = <strong>${fmtNum(vIdeal, 2)} L</strong>
    `;
}