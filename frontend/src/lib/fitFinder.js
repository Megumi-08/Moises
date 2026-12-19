export const APPAREL_SIZE_CHART = [
  {
    size: 'S',
    chestCm: [84, 91],
    waistCm: [68, 76],
    heightCm: [155, 170],
    weightKg: [46, 59],
    garmentChestCm: 96,
    garmentShoulderCm: 43,
  },
  {
    size: 'M',
    chestCm: [92, 98],
    waistCm: [77, 83],
    heightCm: [165, 178],
    weightKg: [58, 71],
    garmentChestCm: 102,
    garmentShoulderCm: 45,
  },
  {
    size: 'L',
    chestCm: [99, 106],
    waistCm: [84, 91],
    heightCm: [172, 184],
    weightKg: [70, 83],
    garmentChestCm: 109,
    garmentShoulderCm: 47,
  },
  {
    size: 'XL',
    chestCm: [107, 114],
    waistCm: [92, 100],
    heightCm: [176, 190],
    weightKg: [82, 97],
    garmentChestCm: 116,
    garmentShoulderCm: 49.5,
  },
  {
    size: 'XXL',
    chestCm: [115, 126],
    waistCm: [101, 114],
    heightCm: [180, 200],
    weightKg: [96, 130],
    garmentChestCm: 124,
    garmentShoulderCm: 52,
  },
];

const SIZE_ORDER = ['S', 'M', 'L', 'XL', 'XXL'];

export function cmToInches(cm) {
  return Math.round((Number(cm || 0) / 2.54) * 10) / 10;
}

export function inchesToCm(inches) {
  return Math.round(Number(inches || 0) * 2.54 * 10) / 10;
}

export function kgToLbs(kg) {
  return Math.round(Number(kg || 0) * 2.20462);
}

export function lbsToKg(lbs) {
  return Math.round((Number(lbs || 0) / 2.20462) * 10) / 10;
}

function scoreRangeFit(value, [min, max]) {
  if (value >= min && value <= max) return 0;
  if (value < min) return min - value;
  return value - max;
}

/**
 * Recommends optimal Moises apparel size ('S' | 'M' | 'L' | 'XL' | 'XXL') from body
 * measurements (in metric cm / kg), silhouette, and fit preference.
 */
export function recommendApparelFit({
  heightCm = 170,
  weightKg = 64,
  chestCm = 94,
  waistCm = 79,
  fitPreference = 'true', // 'tailored' | 'true' | 'relaxed'
  garmentType = 'tailoring', // 'tailoring' | 'dress' | 'trousers' | 'outerwear'
} = {}) {
  const safeHeight = Math.max(140, Math.min(210, Number(heightCm) || 170));
  const safeWeight = Math.max(38, Math.min(140, Number(weightKg) || 64));
  const safeChest = Math.max(72, Math.min(132, Number(chestCm) || 94));
  const safeWaist = Math.max(54, Math.min(122, Number(waistCm) || 79));

  const weights =
    garmentType === 'trousers'
      ? { chest: 0.25, waist: 0.48, weight: 0.17, height: 0.1 }
      : garmentType === 'dress'
        ? { chest: 0.42, waist: 0.36, weight: 0.14, height: 0.08 }
        : { chest: 0.45, waist: 0.25, weight: 0.2, height: 0.1 };

  const scored = APPAREL_SIZE_CHART.map((entry, idx) => {
    const chestPenalty = scoreRangeFit(safeChest, entry.chestCm);
    const waistPenalty = scoreRangeFit(safeWaist, entry.waistCm);
    const weightPenalty = scoreRangeFit(safeWeight, entry.weightKg);
    const heightPenalty = scoreRangeFit(safeHeight, entry.heightCm) * 0.6;

    const totalPenalty =
      chestPenalty * weights.chest +
      waistPenalty * weights.waist +
      weightPenalty * weights.weight +
      heightPenalty * weights.height;

    return { entry, idx, totalPenalty };
  }).sort((a, b) => a.totalPenalty - b.totalPenalty || a.idx - b.idx);

  let bestIdx = scored[0].idx;

  // Adjust size index carefully for preference & layering silhouettes
  if (fitPreference === 'relaxed' && bestIdx < SIZE_ORDER.length - 1) {
    if (scored[0].totalPenalty > 0 || safeChest >= APPAREL_SIZE_CHART[bestIdx].chestCm[1] - 2) {
      bestIdx += 1;
    } else if (garmentType === 'outerwear') {
      bestIdx += 1;
    }
  } else if (fitPreference === 'tailored' && bestIdx > 0) {
    if (safeChest <= APPAREL_SIZE_CHART[bestIdx].chestCm[0] + 2 && safeWaist <= APPAREL_SIZE_CHART[bestIdx].waistCm[0] + 2) {
      bestIdx -= 1;
    }
  }

  const chosen = APPAREL_SIZE_CHART[bestIdx];
  const alternateIdx =
    fitPreference === 'relaxed'
      ? Math.max(0, bestIdx - 1)
      : bestIdx < SIZE_ORDER.length - 1
        ? bestIdx + 1
        : Math.max(0, bestIdx - 1);
  const alternateSize = SIZE_ORDER[alternateIdx];

  const confidence =
    scored[0].totalPenalty <= 1.2
      ? 'Exact Size Match'
      : scored[0].totalPenalty <= 4
        ? 'Close Proportional Match'
        : 'Flexible Fit Match';

  let note = `Balanced shoulder and torso ease for ${garmentType === 'outerwear' ? 'layering over knits' : 'clean drape'}.`;
  if (fitPreference === 'tailored') {
    note = `Closer body-skimming cut through chest and waist; choose ${alternateSize} if you prefer extra room.`;
  } else if (fitPreference === 'relaxed') {
    note = `Allows fluid drape and comfortable movement; ${alternateSize} offers a sharper tailored silhouette.`;
  }

  return {
    recommendedSize: chosen.size,
    alternateSize,
    confidence,
    note,
    garmentChestCm: chosen.garmentChestCm,
    garmentShoulderCm: chosen.garmentShoulderCm,
  };
}

/**
 * Recommends optimal Moises beauty product volume / edition, duration, and dosage
 * based on skin profile, daily frequency, and usage horizon.
 */
export function recommendBeautySize({
  skinType = 'balanced', // 'dry' | 'balanced' | 'oily' | 'sensitive'
  frequency = 'twice', // 'twice' | 'daily' | 'weekly'
  horizon = 'standard', // 'travel' | 'standard' | 'ritual'
  climate = 'temperate', // 'humid' | 'temperate' | 'dry'
} = {}) {
  const dailyApplications = frequency === 'twice' ? 2 : frequency === 'daily' ? 1 : 0.3;

  let tierKey = horizon;
  if (horizon === 'standard' && (skinType === 'dry' || climate === 'dry') && frequency === 'twice') {
    tierKey = 'ritual';
  }

  if (tierKey === 'travel') {
    const weeks = Math.max(2, Math.round(30 / (dailyApplications * 1.4) / 7));
    return {
      recommendedEdition: 'Travel Discovery · 15–30 ml',
      volumeRange: '15–30 ml',
      durationEstimate: `Approx. ${weeks}–${weeks + 2} weeks`,
      dosageGuide:
        skinType === 'sensitive'
          ? 'Start with 1–2 drops / pea-sized layer once every evening to patch-test smoothly.'
          : '2–3 drops (serum) or 1 coin-sized pour (toner) per application.',
      ritualTip:
        climate === 'humid'
          ? 'Keep layers sheer and breathable to avoid excess midday shine.'
          : 'Press gently onto damp skin to seal hydration.',
    };
  }

  if (tierKey === 'ritual') {
    const weeks = Math.max(8, Math.round(140 / (dailyApplications * 1.6) / 7));
    return {
      recommendedEdition: 'Extended Value / Duo · 100–200 ml',
      volumeRange: '100–200 ml',
      durationEstimate: `Approx. ${weeks}–${weeks + 4} weeks`,
      dosageGuide:
        skinType === 'dry' || climate === 'dry'
          ? 'Layer 3–4 drops or double-pat toner morning and night for deep barrier cushion.'
          : 'Consistent 2–3 pump / drop cadence across morning and evening rituals.',
      ritualTip:
        skinType === 'sensitive'
          ? 'Best suited for calm, barrier-first staple formulas you already love using daily.'
          : 'Ideal value size for continuous glass-skin hydration and neck/décolleté coverage.',
    };
  }

  const weeks = Math.max(5, Math.round(65 / (dailyApplications * 1.45) / 7));
  return {
    recommendedEdition: 'Standard Retail Size · 50–100 ml',
    volumeRange: '50–100 ml',
    durationEstimate: `Approx. ${weeks}–${weeks + 3} weeks`,
    dosageGuide:
      skinType === 'oily'
        ? '2 drops of active serum or lightweight gel layer focused on T-zone and cheeks.'
        : '2–3 drops (serum) or pearl-sized cream smoothed evenly across face and neck.',
    ritualTip:
      climate === 'dry'
        ? 'Follow immediately with ceramide cream or SPF50 sun serum to prevent moisture loss.'
        : 'Balances potency and freshness so active ingredients stay peak-effective until finished.',
  };
}
