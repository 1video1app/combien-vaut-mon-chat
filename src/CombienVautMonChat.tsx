import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Copy,
  Download,
  Infinity as InfinityIcon,
  RotateCcw,
  Shuffle,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  playClick,
  playError,
  playFanfare,
  playPop,
  playSpinTick,
  playSuccess,
} from './sfx';

type Step = 'intro' | 'photo_judge' | 'quiz' | 'scan' | 'verdict';
type CoatId = 'roux' | 'noir' | 'tigre' | 'tuxedo' | 'blanc' | 'calico';
type StampId = 'invendable' | 'lidl' | 'leboncoin' | 'aristochat' | 'louvre';

interface CoatOption {
  id: CoatId;
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  earInner: string;
  eye: string;
  pattern: 'solid' | 'tabby' | 'tuxedo' | 'calico';
}

interface QuizOption {
  id: string;
  emoji: string;
  label: string;
  sub: string;
  deltaEur: number;
  roast: string;
  rare?: boolean;
  mode?: 'trash_force';
}

interface QuizQuestion {
  id: string;
  prompt: string;
  options: QuizOption[];
}

interface StampMeta {
  id: StampId;
  label: string;
  color: string;
  borderClass: string;
  bgClass: string;
  textClass: string;
}

interface PhotoJudgment {
  score10: number;
  title: string;
  roast: string;
  deltaEur: number;
  color: string;
  pixelTag: string;
  symmetryPct: number;
  charismaPct: number;
  chonkPct: number;
}

interface VerdictResult {
  displayName: string;
  priceEur: number;
  hasDecimals: boolean;
  stamp: StampMeta;
  equivalent: string;
  roast: string;
  sentimentalText: string;
  sentimentalTrash: boolean;
  highlights: { emoji: string; label: string; deltaEur: number }[];
  coat: CoatOption;
  photoScoreLabel: string | null;
}

interface HallOfFameEntry {
  id: string;
  name: string;
  stampLabel: string;
  stampColor: string;
  priceEur: number;
  hasDecimals: boolean;
}

const STORAGE_KEY = '1v1a:ep01:hall-of-fame-v2';
const MAX_HOF = 5;
const SCAN_DURATION_MS = 1100;
const PHOTO_SCAN_DURATION_MS = 1250;
const AUTO_ADVANCE_MS = 420;

const RANDOM_NAMES = [
  'Gribouille',
  'Croquette',
  'Pixel',
  'Moustache',
  'Chaussette',
  'Pâté',
  'Simba',
  'Tartine',
  'Nugget',
  'Cacahuète',
  'Biscotte',
  'Turbo',
];

const COATS: CoatOption[] = [
  {
    id: 'roux',
    label: 'Roux',
    primary: '#EA8C3F',
    secondary: '#B95E20',
    accent: '#FDE6C4',
    earInner: '#F9A8B8',
    eye: '#22D3EE',
    pattern: 'tabby',
  },
  {
    id: 'noir',
    label: 'Noir',
    primary: '#1E2235',
    secondary: '#0F1322',
    accent: '#334155',
    earInner: '#9D4E6F',
    eye: '#FBBF24',
    pattern: 'solid',
  },
  {
    id: 'tigre',
    label: 'Tigré',
    primary: '#8B7D6B',
    secondary: '#4B4135',
    accent: '#D6CEC2',
    earInner: '#E5989B',
    eye: '#A3E635',
    pattern: 'tabby',
  },
  {
    id: 'tuxedo',
    label: 'Tuxedo',
    primary: '#1B1F30',
    secondary: '#0E1220',
    accent: '#F1F5F9',
    earInner: '#F472B6',
    eye: '#22D3EE',
    pattern: 'tuxedo',
  },
  {
    id: 'blanc',
    label: 'Blanc',
    primary: '#EEF2FF',
    secondary: '#CBD5E1',
    accent: '#FFFFFF',
    earInner: '#F9A8D4',
    eye: '#38BDF8',
    pattern: 'solid',
  },
  {
    id: 'calico',
    label: 'Calico',
    primary: '#F8FAFC',
    secondary: '#EA8C3F',
    accent: '#1E293B',
    earInner: '#F9A8B8',
    eye: '#34D399',
    pattern: 'calico',
  },
];

const QUESTIONS: QuizQuestion[] = [
  {
    id: 'physique',
    prompt: 'Son physique, on se dit la vérité ?',
    options: [
      {
        id: 'top_model',
        emoji: '🦁',
        label: 'Top Model',
        sub: 'Maine Coon / Bengal',
        deltaEur: 1400,
        roast: 'Pose mieux que toi',
      },
      {
        id: 'poulet_cru',
        emoji: '🍗',
        label: 'Poulet cru',
        sub: 'Sphynx à poil zéro',
        deltaEur: 950,
        roast: 'Cher mais un peu effrayant',
      },
      {
        id: 'patate',
        emoji: '🥔',
        label: 'Grosse patate',
        sub: 'Chonk illégal au sol',
        deltaEur: 250,
        roast: 'Aérodynamique d’un parpaing',
      },
      {
        id: 'poubelle',
        emoji: '🦝',
        label: 'Chat de poubelle',
        sub: 'Trouvé dehors gratuit',
        deltaEur: -120,
        roast: '0 € d’achat, 100 % rue',
      },
    ],
  },
  {
    id: 'rappel',
    prompt: 'Quand tu l’appelles, il fait quoi ?',
    options: [
      {
        id: 'vu',
        emoji: '👑',
        label: 'Te laisse en « vu »',
        sub: 'Mépris de PDG',
        deltaEur: 180,
        roast: 'Tu travailles pour lui',
      },
      {
        id: 'bouffe',
        emoji: '🍗',
        label: 'Vient pour manger',
        sub: 'Uniquement si croquettes',
        deltaEur: -150,
        roast: 'Intéressé comme ton ex',
      },
      {
        id: 'calin',
        emoji: '🦄',
        label: 'Il vient câliner',
        sub: 'Bug dans la matrice',
        deltaEur: 3500,
        roast: 'Espèce en voie d’extinction !',
        rare: true,
      },
      {
        id: 'derriere',
        emoji: '🍑',
        label: 'Montre son derrière',
        sub: 'Et repart direct',
        deltaEur: -420,
        roast: 'Zéro respect, zéro honte',
      },
    ],
  },
  {
    id: 'crime',
    prompt: 'Son plus gros crime chez toi ?',
    options: [
      {
        id: 'canape',
        emoji: '🛋️',
        label: 'Canapé en gruyère',
        sub: 'Décoration moderne',
        deltaEur: -950,
        roast: 'Facture IKEA très salée',
      },
      {
        id: 'vomi',
        emoji: '🤮',
        label: 'Vomi sur le tapis',
        sub: 'Jamais le carrelage',
        deltaEur: -780,
        roast: 'Précision de sniper',
      },
      {
        id: 'sprint',
        emoji: '👹',
        label: 'Sprint à 3h14',
        sub: 'Possédé dans le couloir',
        deltaEur: -250,
        roast: 'Appelle un exorciste',
      },
      {
        id: 'ange',
        emoji: '😇',
        label: 'C’est un ange',
        sub: 'Rien du tout (tu mens)',
        deltaEur: 600,
        roast: 'Très suspect mais OK',
      },
    ],
  },
  {
    id: 'qi',
    prompt: 'Niveau QI, on est où ?',
    options: [
      {
        id: 'genie',
        emoji: '🧠',
        label: 'Génie du mal',
        sub: 'Ouvre les portes seul',
        deltaEur: 1600,
        roast: 'Il va voler ton code Wi-Fi',
      },
      {
        id: 'neurone',
        emoji: '🍊',
        label: '1 seul neurone',
        sub: 'Partagé en Wi-Fi',
        deltaEur: -310,
        roast: 'Écran bleu Windows',
      },
      {
        id: 'fantome',
        emoji: '👻',
        label: 'Fixe le mur vide',
        sub: 'À 2h du mat’ tranquille',
        deltaEur: 320,
        roast: 'Détecteur de fantômes',
      },
      {
        id: 'vitre',
        emoji: '🧱',
        label: 'Fonce dans les vitres',
        sub: 'Même celles fermées',
        deltaEur: -540,
        roast: 'QI température ambiante',
      },
    ],
  },
  {
    id: 'cout',
    prompt: 'Combien il te coûte vraiment ?',
    options: [
      {
        id: 'saumon',
        emoji: '🥂',
        label: 'Pâtée bio & saumon',
        sub: 'Mange mieux que moi',
        deltaEur: -450,
        roast: 'Petit bourgeois poilu',
      },
      {
        id: 'veto',
        emoji: '🏥',
        label: 'Le véto est riche',
        sub: 'Porsche payée par lui',
        deltaEur: -1200,
        roast: 'Gouffre financier officiel',
      },
      {
        id: 'souris',
        emoji: '🐀',
        label: 'Paie en souris',
        sub: 'Cadeaux douteux',
        deltaEur: 210,
        roast: 'Dégoûtant mais honnête',
      },
      {
        id: 'carton',
        emoji: '📦',
        label: 'Préfère le carton',
        sub: 'Panier à 80 € ignoré',
        deltaEur: -190,
        roast: 'Arnaque totale',
      },
    ],
  },
  {
    id: 'offre',
    prompt: 'Un milliardaire t’offre 100 000 € pour lui ?',
    options: [
      {
        id: 'moi_paye',
        emoji: '💸',
        label: 'C’est MOI qui paye',
        sub: 'Prends-le stp merci',
        deltaEur: -1500,
        roast: 'Tu veux t’en débarrasser',
        mode: 'trash_force',
      },
      {
        id: 'cadeau',
        emoji: '🎁',
        label: 'Paquet cadeau direct',
        sub: 'Avec un joli nœud',
        deltaEur: -650,
        roast: 'Aucun cœur détecté',
      },
      {
        id: 'negocie',
        emoji: '🤝',
        label: 'On monte à 150k €',
        sub: 'Business is business',
        deltaEur: 1200,
        roast: 'Agent immobilier félin',
      },
      {
        id: 'bagarre',
        emoji: '🛡️',
        label: 'Je te démarre direct',
        sub: 'Touche pas à un poil',
        deltaEur: 2400,
        roast: 'Garde du corps activé',
      },
    ],
  },
];

const STAMPS: Record<StampId, StampMeta> = {
  invendable: {
    id: 'invendable',
    label: 'INVENDABLE',
    color: '#FF2E7E',
    borderClass: 'border-[#FF2E7E]/55 studio-border-pink',
    bgClass: 'bg-[#FF2E7E]/15',
    textClass: 'text-[#FF2E7E]',
  },
  lidl: {
    id: 'lidl',
    label: 'PROMO LIDL',
    color: '#F59E0B',
    borderClass: 'border-amber-400/50',
    bgClass: 'bg-amber-400/15',
    textClass: 'text-amber-400',
  },
  leboncoin: {
    id: 'leboncoin',
    label: 'LEBONCOIN',
    color: '#94A3B8',
    borderClass: 'border-slate-400/40',
    bgClass: 'bg-slate-400/15',
    textClass: 'text-slate-200',
  },
  aristochat: {
    id: 'aristochat',
    label: 'ARISTOCHAT',
    color: '#22D3EE',
    borderClass: 'border-[#22D3EE]/50 studio-border-cyan',
    bgClass: 'bg-[#22D3EE]/15',
    textClass: 'text-[#22D3EE]',
  },
  louvre: {
    id: 'louvre',
    label: 'VOLÉ AU LOUVRE',
    color: '#FBBF24',
    borderClass: 'border-[#FBBF24]/60 shadow-[0_0_0_1px_rgba(251,191,36,0.5)]',
    bgClass: 'bg-[#FBBF24]/15',
    textClass: 'text-[#FBBF24]',
  },
};

const LIDL_PRICES = [0.99, 2.5, 4.99, 7.5, 12];
const SCAN_FAKE_PRICES = [
  '-890 €',
  '2,50 €',
  '45 000 €',
  '0,99 €',
  '-1 420 €',
  '19 800 €',
  '4,99 €',
  '620 €',
];
const SCAN_MESSAGES = [
  'Recherche sur LeBonCoin…',
  'Calcul des dégâts canapé…',
  'Appel d’urgence au véto…',
];
const PHOTO_SCAN_MESSAGES = [
  'Scan de la symétrie du museau…',
  'Mesure du taux de mépris…',
  'Détection du nombre de neurones…',
];

const INT_FMT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const DEC_FMT = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatPrice(value: number, hasDecimals = false): string {
  const abs = Math.abs(value);
  const formatted = hasDecimals
    ? DEC_FMT.format(abs)
    : INT_FMT.format(Math.round(abs));
  return value < 0 ? `−${formatted} €` : `${formatted} €`;
}

function formatDelta(value: number): string {
  const sign = value >= 0 ? '+' : '−';
  return `${sign}${INT_FMT.format(Math.abs(Math.round(value)))} €`;
}

function formatScore10(score: number): string {
  return score.toFixed(1).replace('.', ',');
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function buildPhotoJudgmentFromMetrics(
  score10: number,
  symmetryPct: number,
  charismaPct: number,
  chonkPct: number,
  pixelTag: string
): PhotoJudgment {
  const roundedScore = Math.round(clamp(score10, 2.4, 9.7) * 10) / 10;

  let title: string;
  let roast: string;
  let deltaEur: number;
  let color: string;

  if (roundedScore < 3.5) {
    title = 'Tête de gremlin sorti du lave-linge';
    roast = 'Même sa mère a hésité avant de le garder.';
    deltaEur = -650;
    color = '#FF2E7E';
  } else if (roundedScore < 5.5) {
    title = 'Tête à te réveiller à 4h pour rien';
    roast = 'Pas moche, juste un air légèrement suspect.';
    deltaEur = -220;
    color = '#F59E0B';
  } else if (roundedScore < 7.2) {
    title = 'Mignon mais recalé chez Whiskas';
    roast = 'Très correct en photo floue de loin.';
    deltaEur = 280;
    color = '#94A3B8';
  } else if (roundedScore < 8.7) {
    title = 'BG certifié · Voleur de likes';
    roast = 'Il a clairement plus de charisme que toi.';
    deltaEur = 950;
    color = '#22D3EE';
  } else {
    title = 'Top Model illégal';
    roast = 'Plus beau que 94 % de tes abonnés. Factuel.';
    deltaEur = 1850;
    color = '#FBBF24';
  }

  return {
    score10: roundedScore,
    title,
    roast,
    deltaEur,
    color,
    pixelTag,
    symmetryPct: Math.round(clamp(symmetryPct, 42, 98)),
    charismaPct: Math.round(clamp(charismaPct, 38, 99)),
    chonkPct: Math.round(clamp(chonkPct, 30, 99)),
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function analyzeCatPhoto(dataUrl: string): Promise<PhotoJudgment> {
  const img = await loadImage(dataUrl);
  if (!img || img.width <= 0 || img.height <= 0) {
    return buildPhotoJudgmentFromMetrics(6.4, 68, 72, 61, '🐾 Pelage certifié authentique');
  }

  try {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return buildPhotoJudgmentFromMetrics(6.4, 68, 72, 61, '🐾 Pelage certifié authentique');
    }

    // Center-crop square into 64x64
    const minSide = Math.min(img.width, img.height);
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    const { data } = ctx.getImageData(0, 0, size, size);
    const totalPixels = size * size;
    const lum = new Float32Array(totalPixels);

    let lumSum = 0;
    let orangeCount = 0;
    let darkCount = 0;
    let warmMidCount = 0;
    let checksum = 0;

    for (let i = 0; i < totalPixels; i++) {
      const o = i * 4;
      const r = data[o] ?? 0;
      const g = data[o + 1] ?? 0;
      const b = data[o + 2] ?? 0;
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      lum[i] = y;
      lumSum += y;

      if (r > 130 && r > g * 1.18 && g > b * 1.15) orangeCount += 1;
      if (y < 55) darkCount += 1;
      if (y >= 70 && y <= 195) warmMidCount += 1;

      if (i % 13 === 0) {
        checksum = (checksum * 31 + r * 3 + g * 5 + b * 7) % 1000003;
      }
    }

    const brightness = lumSum / (totalPixels * 255);
    const orangeRatio = orangeCount / totalPixels;
    const darkRatio = darkCount / totalPixels;
    const warmMidRatio = warmMidCount / totalPixels;

    // Symmetry: compare left vs mirrored right luminance
    let symDiffSum = 0;
    let symSamples = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size / 2; x++) {
        const left = lum[y * size + x] ?? 0;
        const right = lum[y * size + (size - 1 - x)] ?? 0;
        symDiffSum += Math.abs(left - right);
        symSamples += 1;
      }
    }
    const meanSymDiff = symDiffSum / Math.max(1, symSamples);
    const symmetryPct = clamp(100 - meanSymDiff * 0.82, 42, 98);

    // Sharpness: average neighbor luminance delta
    let edgeSum = 0;
    let edgeSamples = 0;
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = lum[y * size + x] ?? 0;
        const rx = lum[y * size + x + 1] ?? 0;
        const dy = lum[(y + 1) * size + x] ?? 0;
        edgeSum += Math.abs(c - rx) + Math.abs(c - dy);
        edgeSamples += 2;
      }
    }
    const meanEdge = edgeSum / Math.max(1, edgeSamples);
    const sharpnessPct = clamp(24 + meanEdge * 2.4, 35, 98);

    // Central-zone contrast for charisma
    let cSum = 0;
    let cSqSum = 0;
    let cCount = 0;
    for (let y = 16; y < 48; y++) {
      for (let x = 16; x < 48; x++) {
        const v = lum[y * size + x] ?? 0;
        cSum += v;
        cSqSum += v * v;
        cCount += 1;
      }
    }
    const cMean = cSum / Math.max(1, cCount);
    const cStd = Math.sqrt(Math.max(0, cSqSum / Math.max(1, cCount) - cMean * cMean));

    const sigA = (checksum % 100) / 100;
    const sigB = ((checksum >> 4) % 100) / 100;
    const sigC = ((checksum >> 8) % 100) / 100;

    const charismaPct = clamp(32 + cStd * 0.85 + sigA * 24, 38, 99);
    const chonkPct = clamp(26 + warmMidRatio * 56 + sigB * 22, 30, 99);

    // Deterministic score spanning full funny/trash spectrum (2.4 .. 9.7)
    const visualBase =
      (symmetryPct / 100) * 2.6 +
      (sharpnessPct / 100) * 2.0 +
      (charismaPct / 100) * 1.4;
    // Center variance around checksum so photos truly hit gremlin/mid/BG/top-model tiers
    const verdictSwing = (sigC - 0.42) * 5.2;
    const score10 = clamp(1.9 + visualBase * 0.82 + verdictSwing, 2.4, 9.7);

    let pixelTag = '🐾 Pelage certifié authentique';
    if (orangeRatio > 0.18) {
      pixelTag = '🍊 Alerte Chat Roux (1 neurone)';
    } else if (darkRatio > 0.45) {
      pixelTag = '🖤 Mode Ninja / Trou Noir';
    } else if (brightness > 0.72) {
      pixelTag = '☁️ Boule de Nuage Royal';
    } else if (sharpnessPct < 52) {
      pixelTag = '📸 Flou suspect (bouge trop)';
    } else if (symmetryPct >= 82) {
      pixelTag = '📐 Symétrie de statue grecque';
    }

    return buildPhotoJudgmentFromMetrics(
      score10,
      symmetryPct,
      charismaPct,
      chonkPct,
      pixelTag
    );
  } catch {
    return buildPhotoJudgmentFromMetrics(6.4, 68, 72, 61, '🐾 Pelage certifié authentique');
  }
}

function computeVerdict(
  name: string,
  coatId: CoatId,
  answers: Record<string, string>,
  photoJudgment: PhotoJudgment | null
): VerdictResult {
  const coat = COATS.find((c) => c.id === coatId) ?? COATS[0];
  const displayName = name.trim() || 'Chat Mystère';

  const highlightPool: { emoji: string; label: string; deltaEur: number }[] = [];
  let rawSum = 400;
  let trashForced = false;

  const activeQuestions = photoJudgment ? QUESTIONS.slice(1) : QUESTIONS;

  if (photoJudgment) {
    rawSum += photoJudgment.deltaEur;
    highlightPool.push({
      emoji: '📸',
      label: `Physique ${formatScore10(photoJudgment.score10)}/10`,
      deltaEur: photoJudgment.deltaEur,
    });
  }

  for (const q of activeQuestions) {
    const picked = q.options.find((opt) => opt.id === answers[q.id]);
    if (!picked) continue;
    rawSum += picked.deltaEur;
    highlightPool.push({
      emoji: picked.emoji,
      label: picked.label,
      deltaEur: picked.deltaEur,
    });
    if (picked.mode === 'trash_force') {
      trashForced = true;
    }
  }

  let priceEur: number;
  let hasDecimals = false;
  let stamp: StampMeta;
  let equivalent: string;
  let roast: string;

  if (rawSum <= -400 || (trashForced && rawSum <= 500)) {
    stamp = STAMPS.invendable;
    const negVal = Math.min(-190, Math.round(rawSum / 10) * 10);
    priceEur = negVal === 0 ? -420 : negVal;
    equivalent = 'Soit : tu donnes le chat + un billet + tes excuses.';
    roast =
      'Même sur LeBonCoin en « à donner contre bons soins », personne répond.';
  } else if (rawSum <= 150) {
    stamp = STAMPS.lidl;
    const idx = Math.abs(rawSum) % LIDL_PRICES.length;
    priceEur = LIDL_PRICES[idx] ?? 2.5;
    hasDecimals = !Number.isInteger(priceEur);
    equivalent = 'Soit : un kebab sans boisson (et sans sauce blanche).';
    roast =
      'Garde-le : en brocante on t’en propose deux toupies Beyblade et un Mars.';
  } else if (rawSum <= 1200) {
    stamp = STAMPS.leboncoin;
    priceEur = Math.max(180, Math.min(980, Math.round(rawSum / 10) * 10));
    equivalent = 'Soit : une trottinette électrique volée sur un parking.';
    roast =
      'Prix correct d’occasion. Rayures sur les accoudoirs non garanties.';
  } else if (rawSum <= 4500) {
    stamp = STAMPS.aristochat;
    priceEur = Math.max(1250, Math.min(4500, Math.round(rawSum / 50) * 50));
    equivalent = 'Soit : une Clio 2 avec contrôle technique presque valide.';
    roast =
      'Petit bourgeois à moustaches. Il mérite sa propre carte bancaire.';
  } else {
    stamp = STAMPS.louvre;
    const boosted = Math.round(((rawSum - 4500) * 11 + 12400) / 100) * 100;
    priceEur = Math.max(12400, Math.min(84900, boosted));
    equivalent = 'Soit : une Rolex (mais couverte de poils de chat).';
    roast =
      'Interdiction de le laisser sortir sans garde du corps et sachet de thon.';
  }

  const highlights = [...highlightPool]
    .sort((a, b) => Math.abs(b.deltaEur) - Math.abs(a.deltaEur))
    .slice(0, 3);

  const sentimentalTrash = trashForced;
  const sentimentalText = sentimentalTrash
    ? 'Valeur sentimentale : très discutable (mais tu vas quand même le garder)'
    : 'Valeur sentimentale : ∞ € (non négociable)';

  const photoScoreLabel = photoJudgment
    ? `📸 PHYSIQUE : ${formatScore10(photoJudgment.score10)} / 10`
    : null;

  return {
    displayName,
    priceEur,
    hasDecimals,
    stamp,
    equivalent,
    roast,
    sentimentalText,
    sentimentalTrash,
    highlights,
    coat,
    photoScoreLabel,
  };
}

function loadHallOfFame(): HallOfFameEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HOF) : [];
  } catch {
    return [];
  }
}

function persistHallOfFame(entries: HallOfFameEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage errors
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

function drawStylizedCat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  coat: CoatOption
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#07080F';
  ctx.fill();
  ctx.clip();

  const grad = ctx.createRadialGradient(cx, cy - radius * 0.2, 8, cx, cy, radius);
  grad.addColorStop(0, 'rgba(34,211,238,0.18)');
  grad.addColorStop(1, 'rgba(7,8,15,0.95)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  const earH = radius * 0.48;
  const headY = cy + radius * 0.12;
  const headR = radius * 0.56;

  // Left ear
  ctx.beginPath();
  ctx.moveTo(cx - headR * 0.85, headY - headR * 0.28);
  ctx.lineTo(cx - headR * 0.78, headY - headR * 0.28 - earH);
  ctx.lineTo(cx - headR * 0.15, headY - headR * 0.72);
  ctx.closePath();
  ctx.fillStyle = coat.pattern === 'calico' ? coat.secondary : coat.primary;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - headR * 0.7, headY - headR * 0.38);
  ctx.lineTo(cx - headR * 0.67, headY - headR * 0.32 - earH * 0.6);
  ctx.lineTo(cx - headR * 0.3, headY - headR * 0.65);
  ctx.closePath();
  ctx.fillStyle = coat.earInner;
  ctx.fill();

  // Right ear
  ctx.beginPath();
  ctx.moveTo(cx + headR * 0.85, headY - headR * 0.28);
  ctx.lineTo(cx + headR * 0.78, headY - headR * 0.28 - earH);
  ctx.lineTo(cx + headR * 0.15, headY - headR * 0.72);
  ctx.closePath();
  ctx.fillStyle = coat.pattern === 'calico' ? coat.accent : coat.primary;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + headR * 0.7, headY - headR * 0.38);
  ctx.lineTo(cx + headR * 0.67, headY - headR * 0.32 - earH * 0.6);
  ctx.lineTo(cx + headR * 0.3, headY - headR * 0.65);
  ctx.closePath();
  ctx.fillStyle = coat.earInner;
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.ellipse(cx, headY, headR * 1.05, headR * 0.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = coat.primary;
  ctx.fill();

  if (coat.pattern === 'tabby') {
    ctx.strokeStyle = coat.secondary;
    ctx.lineWidth = Math.max(3, radius * 0.05);
    ctx.lineCap = 'round';
    for (const dx of [-0.26, 0, 0.26]) {
      ctx.beginPath();
      ctx.moveTo(cx + headR * dx, headY - headR * 0.75);
      ctx.lineTo(cx + headR * dx * 0.8, headY - headR * 0.42);
      ctx.stroke();
    }
  } else if (coat.pattern === 'tuxedo') {
    ctx.beginPath();
    ctx.moveTo(cx, headY - headR * 0.2);
    ctx.lineTo(cx - headR * 0.55, headY + headR * 0.8);
    ctx.lineTo(cx + headR * 0.55, headY + headR * 0.8);
    ctx.closePath();
    ctx.fillStyle = coat.accent;
    ctx.fill();
  } else if (coat.pattern === 'calico') {
    ctx.beginPath();
    ctx.arc(cx - headR * 0.42, headY - headR * 0.22, headR * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = coat.secondary;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + headR * 0.48, headY - headR * 0.12, headR * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = coat.accent;
    ctx.fill();
  }

  // Eyes
  const eyeY = headY - headR * 0.05;
  const eyeDx = headR * 0.38;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * eyeDx, eyeY, headR * 0.18, headR * 0.15, 0, 0, Math.PI * 2);
    ctx.fillStyle = coat.eye;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + side * eyeDx, eyeY, headR * 0.06, headR * 0.13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#07080F';
    ctx.fill();
  }

  // Nose
  ctx.beginPath();
  ctx.moveTo(cx - headR * 0.1, headY + headR * 0.18);
  ctx.lineTo(cx + headR * 0.1, headY + headR * 0.18);
  ctx.lineTo(cx, headY + headR * 0.3);
  ctx.closePath();
  ctx.fillStyle = '#FB7185';
  ctx.fill();

  // Whiskers
  ctx.strokeStyle = coat.id === 'noir' ? '#94A3B8' : '#334155';
  ctx.lineWidth = Math.max(2, radius * 0.018);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * headR * 0.38, headY + headR * 0.22);
    ctx.lineTo(cx + side * headR * 1.15, headY + headR * 0.14);
    ctx.moveTo(cx + side * headR * 0.38, headY + headR * 0.34);
    ctx.lineTo(cx + side * headR * 1.12, headY + headR * 0.42);
    ctx.stroke();
  }

  ctx.restore();
}

function CoatAvatar({ coat, size = 80 }: { coat: CoatOption; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-full border border-white/15 bg-[#07080F]"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="32" fill="#07080F" />
      <polygon
        points="15,29 17,11 29,21"
        fill={coat.pattern === 'calico' ? coat.secondary : coat.primary}
      />
      <polygon points="18,27 19.5,16 27,22" fill={coat.earInner} />
      <polygon
        points="49,29 47,11 35,21"
        fill={coat.pattern === 'calico' ? coat.accent : coat.primary}
      />
      <polygon points="46,27 44.5,16 37,22" fill={coat.earInner} />
      <ellipse cx="32" cy="37" rx="20" ry="17" fill={coat.primary} />
      {coat.pattern === 'tabby' && (
        <g stroke={coat.secondary} strokeWidth="2.4" strokeLinecap="round">
          <line x1="27" y1="22" x2="28" y2="29" />
          <line x1="32" y1="21" x2="32" y2="29" />
          <line x1="37" y1="22" x2="36" y2="29" />
        </g>
      )}
      {coat.pattern === 'tuxedo' && (
        <polygon points="32,33 21,52 43,52" fill={coat.accent} />
      )}
      {coat.pattern === 'calico' && (
        <>
          <circle cx="22" cy="32" r="8" fill={coat.secondary} />
          <circle cx="43" cy="34" r="7" fill={coat.accent} />
        </>
      )}
      <ellipse cx="24" cy="36" rx="3.5" ry="2.8" fill={coat.eye} />
      <ellipse cx="24" cy="36" rx="1.2" ry="2.5" fill="#07080F" />
      <ellipse cx="40" cy="36" rx="3.5" ry="2.8" fill={coat.eye} />
      <ellipse cx="40" cy="36" rx="1.2" ry="2.5" fill="#07080F" />
      <polygon points="29.5,41 34.5,41 32,44" fill="#FB7185" />
      <g
        stroke={coat.id === 'noir' ? '#94A3B8' : '#334155'}
        strokeWidth="1.4"
        strokeLinecap="round"
      >
        <line x1="21" y1="42" x2="9" y2="40" />
        <line x1="21" y1="45" x2="9" y2="47" />
        <line x1="43" y1="42" x2="55" y2="40" />
        <line x1="43" y1="45" x2="55" y2="47" />
      </g>
    </svg>
  );
}

async function downloadVerdictCard(
  photoDataUrl: string | null,
  verdict: VerdictResult
): Promise<void> {
  const W = 900;
  const H = 1125;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#07080F';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 45) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 45) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  const glow = ctx.createRadialGradient(W / 2, 220, 40, W / 2, 220, 460);
  glow.addColorStop(0, `${verdict.stamp.color}2B`);
  glow.addColorStop(1, 'rgba(7, 8, 15, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const pad = 44;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
  ctx.fillStyle = '#0D1020';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = verdict.stamp.color;
  ctx.stroke();

  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CAT-COTE™  //  VERDICT OFFICIEL', 88, 108);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('EP. #01', W - 88, 108);

  // Avatar
  const avatarX = W / 2;
  const avatarY = 264;
  const avatarR = 110;

  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 8, 0, Math.PI * 2);
  ctx.strokeStyle = verdict.stamp.color;
  ctx.lineWidth = 4;
  ctx.stroke();

  let drewPhoto = false;
  if (photoDataUrl) {
    const img = await loadImage(photoDataUrl);
    if (img && img.width > 0 && img.height > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
      ctx.clip();
      const scale = Math.max((avatarR * 2) / img.width, (avatarR * 2) / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, avatarX - dw / 2, avatarY - dh / 2, dw, dh);
      ctx.restore();
      drewPhoto = true;
    }
  }
  if (!drewPhoto) {
    drawStylizedCat(ctx, avatarX, avatarY, avatarR, verdict.coat);
  }

  // Tilted Stamp Badge
  ctx.save();
  ctx.translate(avatarX, avatarY + avatarR - 6);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.font = '900 26px "JetBrains Mono", monospace';
  const sLabel = verdict.stamp.label;
  const sw = ctx.measureText(sLabel).width + 48;
  drawRoundedRect(ctx, -sw / 2, -26, sw, 52, 12);
  ctx.fillStyle = '#07080F';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = verdict.stamp.color;
  ctx.stroke();
  ctx.fillStyle = verdict.stamp.color;
  ctx.textAlign = 'center';
  ctx.fillText(sLabel, 0, 9);
  ctx.restore();

  // Name
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 50px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(fitText(ctx, verdict.displayName, W - 160), W / 2, 464);

  // Optional Photo Score pill
  let priceBoxY = 496;
  if (verdict.photoScoreLabel) {
    ctx.font = '700 20px "JetBrains Mono", monospace';
    const pw = ctx.measureText(verdict.photoScoreLabel).width + 40;
    drawRoundedRect(ctx, (W - pw) / 2, 480, pw, 38, 19);
    ctx.fillStyle = 'rgba(34,211,238,0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,211,238,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.textAlign = 'center';
    ctx.fillText(verdict.photoScoreLabel, W / 2, 506);
    priceBoxY = 532;
  }

  // Price Box
  const priceBoxH = 168;
  drawRoundedRect(ctx, 88, priceBoxY, W - 176, priceBoxH, 24);
  ctx.fillStyle = '#07080F';
  ctx.fill();
  ctx.strokeStyle = verdict.stamp.color;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('ESTIMATION DU TRIBUNAL FÉLIN', W / 2, priceBoxY + 36);

  ctx.fillStyle = verdict.stamp.color;
  ctx.font = '900 82px "JetBrains Mono", monospace';
  ctx.fillText(formatPrice(verdict.priceEur, verdict.hasDecimals), W / 2, priceBoxY + 118);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 22px "Space Grotesk", sans-serif';
  ctx.fillText(fitText(ctx, verdict.equivalent, W - 210), W / 2, priceBoxY + 150);

  // Roast
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 23px "Space Grotesk", sans-serif';
  ctx.fillText(fitText(ctx, verdict.roast, W - 170), W / 2, priceBoxY + priceBoxH + 46);

  // 3 Highlights
  let rowY = priceBoxY + priceBoxH + 104;
  for (const h of verdict.highlights) {
    drawRoundedRect(ctx, 88, rowY - 32, W - 176, 46, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 22px "Space Grotesk", sans-serif';
    ctx.fillText(fitText(ctx, `${h.emoji}  ${h.label}`, W - 340), 110, rowY);

    ctx.textAlign = 'right';
    ctx.fillStyle = h.deltaEur >= 0 ? '#22D3EE' : '#FF2E7E';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(formatDelta(h.deltaEur), W - 110, rowY);
    rowY += 54;
  }

  // Sentimental twist
  drawRoundedRect(ctx, 88, 976, W - 176, 56, 14);
  ctx.fillStyle = 'rgba(255,46,126,0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,46,126,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 19px "JetBrains Mono", monospace';
  ctx.fillText(fitText(ctx, verdict.sentimentalText.toUpperCase(), W - 210), W / 2, 1011);

  ctx.fillStyle = '#64748B';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('1VIDÉO1APP · #01 · COMBIEN VAUT MON CHAT ?', W / 2, 1062);

  const slug =
    verdict.displayName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'chat';

  const link = document.createElement('a');
  link.download = `cat-cote-${slug}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function Ep01App() {
  const [step, setStep] = useState<Step>('intro');
  const [name, setName] = useState('');
  const [coatId, setCoatId] = useState<CoatId>('roux');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [photoScanning, setPhotoScanning] = useState(false);
  const [photoScanMsgIdx, setPhotoScanMsgIdx] = useState(0);
  const [photoScanProgress, setPhotoScanProgress] = useState(0);
  const [photoJudgment, setPhotoJudgment] = useState<PhotoJudgment | null>(null);
  const [photoScanRunId, setPhotoScanRunId] = useState(0);

  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pickedFeedback, setPickedFeedback] = useState<QuizOption | null>(null);

  const [scanFakePrice, setScanFakePrice] = useState(SCAN_FAKE_PRICES[0]);
  const [scanMsgIdx, setScanMsgIdx] = useState(0);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanRunId, setScanRunId] = useState(0);

  const [showHof, setShowHof] = useState(false);
  const [hallOfFame, setHallOfFame] = useState<HallOfFameEntry[]>(() =>
    typeof window !== 'undefined' ? loadHallOfFame() : []
  );
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const isAdvancingRef = useRef(false);

  const activeCoat = COATS.find((c) => c.id === coatId) ?? COATS[0];
  const quizQuestions = useMemo(
    () => (photoJudgment ? QUESTIONS.slice(1) : QUESTIONS),
    [photoJudgment]
  );
  const currentQ = quizQuestions[qIndex] ?? quizQuestions[0];

  const verdict = useMemo(
    () => computeVerdict(name, coatId, answers, photoJudgment),
    [name, coatId, answers, photoJudgment]
  );

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Photo Laser Scan & real pixel analysis
  useEffect(() => {
    if (step !== 'photo_judge' || !photoScanning || !photoDataUrl) return;

    let cancelled = false;
    const start = performance.now();
    let tick = 0;

    setPhotoScanProgress(0);
    setPhotoScanMsgIdx(0);

    const analysisPromise = analyzeCatPhoto(photoDataUrl);

    const intervalId = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const ratio = Math.min(1, elapsed / PHOTO_SCAN_DURATION_MS);
      setPhotoScanProgress(Math.round(ratio * 100));
      setPhotoScanMsgIdx(
        Math.min(
          PHOTO_SCAN_MESSAGES.length - 1,
          Math.floor(ratio * PHOTO_SCAN_MESSAGES.length)
        )
      );

      tick += 1;
      if (tick % 3 === 0 && ratio < 0.95) {
        playSpinTick((tick % 5) - 2);
      }

      if (ratio >= 1) {
        window.clearInterval(intervalId);
        void analysisPromise.then((result) => {
          if (cancelled) return;
          setPhotoJudgment(result);
          setPhotoScanning(false);

          if (result.score10 < 3.5) {
            playError();
          } else if (result.score10 < 5.5) {
            playSpinTick(-3);
          } else if (result.score10 < 7.2) {
            playPop();
          } else if (result.score10 < 8.7) {
            playSuccess();
          } else {
            playFanfare();
            void confetti({
              particleCount: 55,
              spread: 68,
              origin: { y: 0.52 },
              colors: ['#FBBF24', '#22D3EE', '#F8FAFC'],
            });
          }
        });
      }
    }, 55);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [step, photoScanning, photoScanRunId, photoDataUrl]);

  // Fast punchy final scanner animation
  useEffect(() => {
    if (step !== 'scan') return;

    const start = performance.now();
    let tick = 0;

    setScanProgress(0);
    setScanMsgIdx(0);
    setScanFakePrice(SCAN_FAKE_PRICES[0]);

    const intervalId = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const ratio = Math.min(1, elapsed / SCAN_DURATION_MS);
      setScanProgress(Math.round(ratio * 100));
      setScanMsgIdx(
        Math.min(SCAN_MESSAGES.length - 1, Math.floor(ratio * SCAN_MESSAGES.length))
      );
      setScanFakePrice(SCAN_FAKE_PRICES[tick % SCAN_FAKE_PRICES.length]);
      tick += 1;

      if (tick % 2 === 0 && ratio < 0.95) {
        playSpinTick((tick % 5) - 2);
      }

      if (ratio >= 1) {
        window.clearInterval(intervalId);
        setStep('verdict');

        if (verdict.stamp.id === 'louvre') {
          playFanfare();
          void confetti({
            particleCount: 85,
            spread: 80,
            origin: { y: 0.52 },
            colors: ['#FBBF24', '#22D3EE', '#FF2E7E', '#F8FAFC'],
          });
          window.setTimeout(() => {
            void confetti({
              particleCount: 55,
              angle: 60,
              spread: 60,
              origin: { x: 0.08, y: 0.65 },
              colors: ['#FBBF24', '#22D3EE'],
            });
            void confetti({
              particleCount: 55,
              angle: 120,
              spread: 60,
              origin: { x: 0.92, y: 0.65 },
              colors: ['#FBBF24', '#FF2E7E'],
            });
          }, 200);
        } else if (verdict.stamp.id === 'aristochat') {
          playSuccess();
          void confetti({
            particleCount: 65,
            spread: 70,
            origin: { y: 0.56 },
            colors: ['#22D3EE', '#FF2E7E', '#F8FAFC'],
          });
        } else if (verdict.stamp.id === 'leboncoin') {
          playSuccess();
          void confetti({
            particleCount: 30,
            spread: 55,
            origin: { y: 0.6 },
            colors: ['#94A3B8', '#22D3EE'],
          });
        } else {
          playError();
        }

        const entry: HallOfFameEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: verdict.displayName,
          stampLabel: verdict.stamp.label,
          stampColor: verdict.stamp.color,
          priceEur: verdict.priceEur,
          hasDecimals: verdict.hasDecimals,
        };
        setHallOfFame((prev) => {
          const next = [...prev, entry]
            .sort((a, b) => b.priceEur - a.priceEur)
            .slice(0, MAX_HOF);
          persistHallOfFame(next);
          return next;
        });
      }
    }, 65);

    return () => window.clearInterval(intervalId);
  }, [step, scanRunId, verdict]);

  const handleRandomName = () => {
    playPop();
    const list = RANDOM_NAMES.filter((n) => n !== name);
    setName(list[Math.floor(Math.random() * list.length)] ?? RANDOM_NAMES[0]);
  };

  const loadPhotoFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Format image requis (JPG, PNG, WebP).');
      return;
    }
    setPhotoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        playPop();
        setPhotoDataUrl(reader.result);
        setPhotoJudgment(null);
      }
    };
    reader.onerror = () => setPhotoError("Impossible de lire l'image.");
    reader.readAsDataURL(file);
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    loadPhotoFile(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    loadPhotoFile(file);
  };

  const handleRemovePhoto = () => {
    playClick();
    setPhotoDataUrl(null);
    setPhotoJudgment(null);
    setPhotoScanning(false);
    setPhotoError(null);
  };

  const handleStartFlow = () => {
    playClick();
    setShowHof(false);
    setPickedFeedback(null);
    isAdvancingRef.current = false;

    if (photoDataUrl) {
      setPhotoJudgment(null);
      setPhotoScanning(true);
      setPhotoScanRunId((r) => r + 1);
      setStep('photo_judge');
    } else {
      setPhotoJudgment(null);
      setQIndex(0);
      setStep('quiz');
    }
  };

  const handleContinueFromPhotoJudge = () => {
    playClick();
    setShowHof(false);
    setQIndex(0);
    setPickedFeedback(null);
    isAdvancingRef.current = false;
    setStep('quiz');
  };

  const handlePickOption = (option: QuizOption) => {
    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;

    if (option.deltaEur >= 0) {
      playPop();
    } else {
      playSpinTick(-3);
    }

    setAnswers((prev) => ({ ...prev, [currentQ.id]: option.id }));
    setPickedFeedback(option);

    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }
    advanceTimerRef.current = window.setTimeout(() => {
      setPickedFeedback(null);
      isAdvancingRef.current = false;
      if (qIndex < quizQuestions.length - 1) {
        setQIndex((i) => i + 1);
      } else {
        setScanRunId((r) => r + 1);
        setStep('scan');
      }
    }, AUTO_ADVANCE_MS);
  };

  const handleBackQuestion = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    isAdvancingRef.current = false;
    setPickedFeedback(null);
    playClick();
    if (qIndex > 0) {
      setQIndex((i) => i - 1);
    } else if (photoJudgment) {
      setPhotoScanning(false);
      setStep('photo_judge');
    } else {
      setStep('intro');
    }
  };

  const handleReplay = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    isAdvancingRef.current = false;
    setPickedFeedback(null);
    setAnswers({});
    setQIndex(0);
    setPhotoJudgment(null);
    setPhotoScanning(false);
    setCopied(false);
    setShowHof(false);
    playClick();
    setStep('intro');
  };

  const handleCopy = async () => {
    const physPart = verdict.photoScoreLabel ? ` · ${verdict.photoScoreLabel}` : '';
    const text = `🐱 ${verdict.displayName} vaut ${formatPrice(verdict.priceEur, verdict.hasDecimals)} [${verdict.stamp.label}]${physPart} — ${verdict.equivalent} — CAT-COTE™ #01`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // Ignore fallback failure
      }
      document.body.removeChild(ta);
    }
    playPop();
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async () => {
    if (downloading) return;
    playClick();
    setDownloading(true);
    try {
      await downloadVerdictCard(photoDataUrl, verdict);
      playSuccess();
    } finally {
      setDownloading(false);
    }
  };

  const handleClearHof = () => {
    playClick();
    setHallOfFame([]);
    persistHallOfFame([]);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      {/* Local CSS for laser scan sweep */}
      <style>{`
        @keyframes catLaserSweep {
          0% { top: 4%; opacity: 0.9; }
          50% { top: 92%; opacity: 1; }
          100% { top: 4%; opacity: 0.9; }
        }
        .cat-laser-line {
          animation: catLaserSweep 1.1s ease-in-out infinite;
        }
      `}</style>

      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoChange}
        className="hidden"
      />

      {/* Minimal top bar */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0D1020] px-3 py-2">
        <span className="font-mono text-xs font-bold tracking-wider text-[#22D3EE]">
          CAT-COTE™
        </span>
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowHof((v) => !v);
          }}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[11px] font-bold transition ${
            showHof
              ? 'border-[#FBBF24]/50 bg-[#FBBF24]/15 text-[#FBBF24]'
              : 'border-white/10 bg-[#07080F] text-slate-200 hover:border-white/25'
          }`}
          aria-label="Hall of Fame"
        >
          <Trophy className="h-3.5 w-3.5" />
          <span>{hallOfFame.length}</span>
        </button>
      </div>

      {/* Hall of Fame Panel */}
      {showHof && (
        <section className="rounded-2xl border border-white/10 bg-[#0D1020] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#FBBF24]" />
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                Hall of Fame local (Top 5)
              </h2>
            </div>
            <div className="flex items-center gap-1">
              {hallOfFame.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHof}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white/10 bg-[#07080F] px-2 font-mono text-[11px] text-slate-400 hover:border-[#FF2E7E]/50 hover:text-[#FF2E7E]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setShowHof(false);
                }}
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-white/10 bg-[#07080F] text-slate-300"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {hallOfFame.length === 0 ? (
            <p className="mt-3 rounded-xl border border-white/10 bg-[#07080F] p-4 text-center text-xs text-slate-400">
              Aucun verdict pour l’instant. Lance le quiz !
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {hallOfFame.map((entry, idx) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#07080F] px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-slate-500">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#F8FAFC]">
                        {entry.name}
                      </p>
                      <p
                        className="truncate font-mono text-[10px] font-bold uppercase"
                        style={{ color: entry.stampColor }}
                      >
                        {entry.stampLabel}
                      </p>
                    </div>
                  </div>
                  <span
                    className="shrink-0 font-mono text-sm font-bold"
                    style={{
                      color: entry.priceEur < 0 ? '#FF2E7E' : entry.stampColor,
                    }}
                  >
                    {formatPrice(entry.priceEur, entry.hasDecimals)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* INTRO SCREEN */}
      {!showHof && step === 'intro' && (
        <section className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-[#0D1020] p-5 text-center studio-border-cyan">
          <div className="w-full">
            <h1 className="text-2xl font-bold text-[#F8FAFC]">
              Combien vaut mon chat ?
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Mets sa photo pour juger son physique · 100 % local
            </p>
          </div>

          {/* Prominent Photo Upload / Drop Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => {
              if (!photoDataUrl) {
                playClick();
                fileInputRef.current?.click();
              }
            }}
            className={`flex min-h-28 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-4 transition ${
              photoDataUrl
                ? 'border-[#22D3EE]/60 bg-[#07080F]'
                : isDragging
                ? 'cursor-pointer border-[#22D3EE] bg-[#22D3EE]/10'
                : 'cursor-pointer border-white/20 bg-[#07080F] hover:border-[#22D3EE]/60'
            }`}
          >
            {photoDataUrl ? (
              <div className="flex w-full flex-col items-center gap-3 sm:flex-row sm:text-left">
                <img
                  src={photoDataUrl}
                  alt={name || 'Ton chat'}
                  className="h-28 w-28 shrink-0 rounded-2xl border-2 border-[#22D3EE] object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col items-center gap-2 sm:items-start">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#22D3EE]">
                    <Camera className="h-3 w-3" />
                    Photo prête · Scan physique activé
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playClick();
                        fileInputRef.current?.click();
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-[#0D1020] px-3 font-mono text-xs font-bold text-[#F8FAFC] transition hover:border-[#22D3EE]"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#22D3EE]" />
                      Changer
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemovePhoto();
                      }}
                      className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-white/15 bg-[#0D1020] px-3 font-mono text-xs font-bold text-slate-300 transition hover:border-[#FF2E7E]/60 hover:text-[#FF2E7E]"
                    >
                      <X className="h-3.5 w-3.5" />
                      Retirer
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <CoatAvatar coat={activeCoat} size={68} />
                <div>
                  <p className="text-sm font-bold text-[#22D3EE]">
                    📸 Ajouter une photo de mon chat
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Pour scanner et juger son physique !
                  </p>
                </div>
              </>
            )}
          </div>

          {photoError && (
            <p className="font-mono text-[11px] text-[#FF2E7E]">{photoError}</p>
          )}

          {/* Fallback coat dots when no photo */}
          {!photoDataUrl && (
            <div className="flex flex-col items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Pas de photo ? Choisis son pelage
              </span>
              <div className="flex items-center justify-center gap-2">
                {COATS.map((coat) => {
                  const selected = coat.id === coatId;
                  return (
                    <button
                      key={coat.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        setCoatId(coat.id);
                      }}
                      title={coat.label}
                      aria-label={`Pelage ${coat.label}`}
                      className={`h-7 w-7 rounded-full border-2 transition active:scale-90 ${
                        selected
                          ? 'scale-110 border-[#22D3EE] shadow-[0_0_0_2px_rgba(34,211,238,0.3)]'
                          : 'border-white/20 opacity-80 hover:opacity-100'
                      }`}
                      style={{
                        background:
                          coat.pattern === 'tuxedo'
                            ? `linear-gradient(135deg, ${coat.primary} 55%, ${coat.accent} 55%)`
                            : coat.pattern === 'calico'
                            ? `linear-gradient(135deg, ${coat.secondary} 35%, ${coat.primary} 35% 70%, ${coat.accent} 70%)`
                            : coat.primary,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Name input + random */}
          <div className="flex w-full items-center gap-2">
            <input
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Prénom du chat..."
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#07080F] px-3.5 text-sm font-medium text-[#F8FAFC] placeholder:text-slate-500 focus:border-[#22D3EE] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleRandomName}
              className="inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#07080F] text-[#22D3EE] transition hover:border-[#22D3EE]/60 active:scale-95"
              title="Prénom aléatoire"
              aria-label="Prénom aléatoire"
            >
              <Shuffle className="h-5 w-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleStartFlow}
            className="min-h-14 w-full rounded-xl bg-[#22D3EE] px-5 text-base font-bold text-[#07080F] transition hover:brightness-110 active:scale-[0.98]"
          >
            {photoDataUrl
              ? '📸 Scanner son physique & évaluer'
              : 'Combien vaut mon chat ?'}
          </button>
        </section>
      )}

      {/* PHOTO JUDGE STEP (Laser Scan + Physical Verdict Card) */}
      {!showHof && step === 'photo_judge' && photoDataUrl && (
        <section
          className="flex flex-col items-center gap-4 rounded-2xl border bg-[#0D1020] p-5 text-center"
          style={{
            borderColor:
              photoScanning || !photoJudgment
                ? 'rgba(34,211,238,0.45)'
                : `${photoJudgment.color}88`,
          }}
        >
          {photoScanning || !photoJudgment ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/35 bg-[#07080F] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#22D3EE]">
                <Camera className="h-3.5 w-3.5 animate-pulse" />
                Analyse physique en cours
              </span>

              {/* Laser scan frame */}
              <div className="relative h-48 w-48 overflow-hidden rounded-2xl border-2 border-[#22D3EE]/50 bg-[#07080F]">
                <img
                  src={photoDataUrl}
                  alt={name || 'Chat scanné'}
                  className="h-full w-full object-cover opacity-90"
                />
                {/* HUD corner brackets */}
                <span className="absolute left-2 top-2 h-5 w-5 border-l-2 border-t-2 border-[#22D3EE]" />
                <span className="absolute right-2 top-2 h-5 w-5 border-r-2 border-t-2 border-[#22D3EE]" />
                <span className="absolute bottom-2 left-2 h-5 w-5 border-b-2 border-l-2 border-[#FF2E7E]" />
                <span className="absolute bottom-2 right-2 h-5 w-5 border-b-2 border-r-2 border-[#FF2E7E]" />

                {/* Sweeping laser line */}
                <div className="cat-laser-line absolute left-0 right-0 h-1 bg-gradient-to-r from-[#22D3EE] via-white to-[#FF2E7E] shadow-[0_0_16px_2px_rgba(34,211,238,0.9)]" />
              </div>

              <p className="font-mono text-xs text-slate-200">
                {PHOTO_SCAN_MESSAGES[photoScanMsgIdx]}
              </p>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#07080F] ring-1 ring-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] to-[#FF2E7E] transition-all duration-75"
                  style={{ width: `${photoScanProgress}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex w-full items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setPhotoScanning(false);
                    setStep('intro');
                  }}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white/10 bg-[#07080F] px-2.5 font-mono text-[11px] font-bold text-slate-300 hover:border-white/25"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Changer photo
                </button>
                <span
                  className="rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold"
                  style={{
                    borderColor: `${photoJudgment.color}77`,
                    backgroundColor: `${photoJudgment.color}18`,
                    color: photoJudgment.color,
                  }}
                >
                  {formatDelta(photoJudgment.deltaEur)}
                </span>
              </div>

              {/* Photo + big tilted /10 badge */}
              <div className="relative mb-2">
                <img
                  src={photoDataUrl}
                  alt={name || 'Ton chat'}
                  className="h-36 w-36 rounded-2xl border-2 object-cover"
                  style={{ borderColor: photoJudgment.color }}
                />
                <span
                  className="absolute -bottom-3 -right-3 -rotate-6 rounded-xl border-2 bg-[#07080F] px-3 py-1 font-mono text-lg font-black"
                  style={{
                    borderColor: photoJudgment.color,
                    color: photoJudgment.color,
                  }}
                >
                  {formatScore10(photoJudgment.score10)} / 10
                </span>
              </div>

              <span className="mt-1 inline-flex items-center rounded-full border border-white/10 bg-[#07080F] px-3 py-1 font-mono text-[11px] font-bold text-slate-200">
                {photoJudgment.pixelTag}
              </span>

              <div>
                <h2 className="text-xl font-bold leading-snug text-[#F8FAFC]">
                  {photoJudgment.title}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {photoJudgment.roast}
                </p>
              </div>

              {/* 3 Visual Progress Bars */}
              <div className="flex w-full flex-col gap-2.5 rounded-xl border border-white/10 bg-[#07080F] p-3.5 text-left">
                {[
                  {
                    label: 'Symétrie BG',
                    pct: photoJudgment.symmetryPct,
                    bar: '#22D3EE',
                  },
                  {
                    label: 'Aura de Mépris',
                    pct: photoJudgment.charismaPct,
                    bar: '#FF2E7E',
                  },
                  {
                    label: 'Indice Chonk',
                    pct: photoJudgment.chonkPct,
                    bar: '#FBBF24',
                  },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold text-slate-300">
                        {stat.label}
                      </span>
                      <span className="font-bold" style={{ color: stat.bar }}>
                        {stat.pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${stat.pct}%`,
                          backgroundColor: stat.bar,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleContinueFromPhotoJudge}
                className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 text-base font-bold text-[#07080F] transition hover:brightness-110 active:scale-[0.98]"
              >
                Continuer le quiz (5 questions)
                <ArrowRight className="h-5 w-5" />
              </button>
            </>
          )}
        </section>
      )}

      {/* EXPRESS VISUAL QUIZ */}
      {!showHof && step === 'quiz' && (
        <section className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0D1020] p-4 sm:p-5">
          {/* Progress header */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackQuestion}
              className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#07080F] text-slate-300 transition hover:border-white/25 hover:text-white"
              aria-label="Retour"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#07080F] ring-1 ring-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] to-[#FF2E7E] transition-all duration-300"
                style={{
                  width: `${((qIndex + 1) / quizQuestions.length) * 100}%`,
                }}
              />
            </div>
            <span className="shrink-0 font-mono text-xs font-bold text-slate-300">
              {qIndex + 1}/{quizQuestions.length}
            </span>
          </div>

          {/* Question title */}
          <h2 className="py-1 text-center text-xl font-bold leading-snug text-[#F8FAFC]">
            {currentQ.prompt}
          </h2>

          {/* 2x2 Big Visual Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            {currentQ.options.map((opt) => {
              const isPicked = pickedFeedback?.id === opt.id;
              const isSelected = answers[currentQ.id] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickOption(opt)}
                  className={`flex min-h-28 flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center transition active:scale-[0.96] ${
                    isPicked
                      ? opt.deltaEur >= 0
                        ? 'scale-[0.98] border-[#22D3EE] bg-[#22D3EE]/15'
                        : 'scale-[0.98] border-[#FF2E7E] bg-[#FF2E7E]/15'
                      : isSelected
                      ? 'border-white/30 bg-white/5'
                      : 'border-white/10 bg-[#07080F] hover:border-white/25'
                  }`}
                >
                  <span className="text-3xl leading-none" aria-hidden="true">
                    {opt.emoji}
                  </span>
                  <span className="text-sm font-bold leading-tight text-[#F8FAFC]">
                    {opt.label}
                  </span>
                  <span className="text-[11px] leading-tight text-slate-400">
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live troll reaction toast */}
          <div className="min-h-10">
            {pickedFeedback && (
              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 font-mono text-xs font-bold ${
                  pickedFeedback.deltaEur >= 0
                    ? 'border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[#22D3EE]'
                    : 'border-[#FF2E7E]/40 bg-[#FF2E7E]/10 text-[#FF2E7E]'
                }`}
              >
                <span className="min-w-0 truncate">
                  {pickedFeedback.emoji} {pickedFeedback.roast}
                </span>
                <span className="shrink-0">
                  {formatDelta(pickedFeedback.deltaEur)}
                </span>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SCANNER TRANSITION */}
      {!showHof && step === 'scan' && (
        <section className="flex flex-col items-center gap-4 rounded-2xl border border-[#22D3EE]/40 bg-[#0D1020] p-6 text-center studio-border-cyan">
          {photoDataUrl ? (
            <img
              src={photoDataUrl}
              alt={verdict.displayName}
              className="h-24 w-24 rounded-full border-2 border-[#22D3EE] object-cover"
            />
          ) : (
            <CoatAvatar coat={activeCoat} size={96} />
          )}

          <div className="font-mono text-5xl font-bold tracking-tight text-[#F8FAFC]">
            {scanFakePrice}
          </div>

          <p className="font-mono text-xs text-slate-300">
            {SCAN_MESSAGES[scanMsgIdx]}
          </p>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#07080F] ring-1 ring-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] to-[#FF2E7E] transition-all duration-75"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        </section>
      )}

      {/* VERDICT SCREEN */}
      {!showHof && step === 'verdict' && (
        <section
          className={`flex flex-col items-center gap-4 rounded-2xl border bg-[#0D1020] p-5 text-center ${verdict.stamp.borderClass}`}
        >
          {/* Avatar + tilted stamp */}
          <div className="relative mb-2">
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt={verdict.displayName}
                className="h-24 w-24 rounded-full border-2 object-cover"
                style={{ borderColor: verdict.stamp.color }}
              />
            ) : (
              <CoatAvatar coat={activeCoat} size={96} />
            )}

            <span
              className={`absolute -bottom-3 left-1/2 -translate-x-1/2 -rotate-6 whitespace-nowrap rounded-lg border-2 bg-[#07080F] px-3 py-0.5 font-mono text-[11px] font-black tracking-wider ${verdict.stamp.textClass}`}
              style={{ borderColor: verdict.stamp.color }}
            >
              {verdict.stamp.label}
            </span>
          </div>

          <div>
            <h1 className="max-w-full truncate text-2xl font-bold text-[#F8FAFC]">
              {verdict.displayName}
            </h1>
            {verdict.photoScoreLabel && (
              <span className="mt-1.5 inline-flex items-center rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-3 py-0.5 font-mono text-[11px] font-bold text-[#22D3EE]">
                {verdict.photoScoreLabel}
              </span>
            )}
          </div>

          {/* Giant Price + Equivalent */}
          <div className="w-full rounded-2xl border border-white/10 bg-[#07080F] p-4">
            <div
              className="font-mono text-5xl font-black tracking-tight sm:text-6xl"
              style={{ color: verdict.stamp.color }}
            >
              {formatPrice(verdict.priceEur, verdict.hasDecimals)}
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-200">
              {verdict.equivalent}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">
            {verdict.roast}
          </p>

          {/* 3 Tribunal highlights */}
          <div className="w-full rounded-xl border border-white/10 bg-[#07080F] p-3 text-left">
            <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Verdict du Tribunal Félin
            </p>
            <ul className="flex flex-col gap-1.5">
              {verdict.highlights.map((h, i) => (
                <li
                  key={`${h.label}-${i}`}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="min-w-0 truncate text-slate-200">
                    {h.emoji} {h.label}
                  </span>
                  <span
                    className={`shrink-0 font-mono font-bold ${
                      h.deltaEur >= 0 ? 'text-[#22D3EE]' : 'text-[#FF2E7E]'
                    }`}
                  >
                    {formatDelta(h.deltaEur)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Sentimental twist */}
          <div
            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 font-mono text-[11px] font-bold ${
              verdict.sentimentalTrash
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                : 'border-[#FF2E7E]/45 bg-[#FF2E7E]/12 text-[#F8FAFC]'
            }`}
          >
            {!verdict.sentimentalTrash && (
              <InfinityIcon className="h-4 w-4 shrink-0 text-[#FF2E7E]" />
            )}
            <span>{verdict.sentimentalText}</span>
          </div>

          {/* Actions */}
          <div className="flex w-full flex-col gap-2">
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownload()}
              className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 text-base font-bold text-[#07080F] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              <Download className="h-5 w-5" />
              {downloading ? 'Génération…' : 'Télécharger la Carte (PNG)'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#07080F] px-3 text-xs font-bold text-[#F8FAFC] transition hover:border-[#22D3EE]/50 active:scale-[0.98]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#22D3EE]" />
                    Copié !
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#22D3EE]" />
                    Copier
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#07080F] px-3 text-xs font-bold text-slate-200 transition hover:border-white/25 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                Rejouer
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
