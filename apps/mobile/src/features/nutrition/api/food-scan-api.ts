import { simulateNetwork } from '@/lib/mock-network';

import { FOOD_CATALOGUE } from '../data/food-catalogue';
import type { Food } from '../nutrition-types';

/**
 * AI food scanning (WBS 3.5.6). In production the photo is uploaded to R2 via a signed URL and
 * the Express API asks Gemini to identify foods; this stub returns a plausible result instead.
 */
export type ScanDetection = {
  id: string;
  food: Food;
  servingId: string;
  quantity: number;
  /** 0–1 model confidence, shown so people know what to double-check. */
  confidence: number;
};

const SAMPLE_RESULTS: [foodId: string, quantity: number, confidence: number][][] = [
  [
    ['chicken-biryani', 1, 0.92],
    ['dahi', 0.5, 0.71],
  ],
  [
    ['chicken-karahi', 1, 0.88],
    ['naan', 1, 0.94],
  ],
  [
    ['daal-chana', 1, 0.83],
    ['roti', 2, 0.9],
    ['fruit-chaat', 1, 0.62],
  ],
];

let nextSampleIndex = 0;

export async function analyzeFoodPhoto(photoUri: string): Promise<ScanDetection[]> {
  void photoUri;
  await simulateNetwork(2200);
  const sample = SAMPLE_RESULTS[nextSampleIndex % SAMPLE_RESULTS.length];
  nextSampleIndex += 1;

  return sample.flatMap(([foodId, quantity, confidence], index) => {
    const food = FOOD_CATALOGUE.find((candidate) => candidate.id === foodId);
    if (!food) return [];
    return [{ id: `detection_${index}`, food, servingId: food.servings[0].id, quantity, confidence }];
  });
}
