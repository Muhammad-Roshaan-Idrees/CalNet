import { roundNutrients, scaleNutrients } from '../lib/nutrient-math';
import type { Food, FoodCategory, Nutrients } from '../nutrition-types';

/**
 * Starter Pakistani and common food catalogue (WBS 3.5.2.2). Values are typical home-cooked
 * estimates per 100 g; the admin catalogue (Supabase) replaces this seed.
 */
type CatalogueSeed = {
  id: string;
  name: string;
  alternateName?: string;
  category: FoodCategory;
  per100Grams: [calories: number, protein: number, carbs: number, fat: number];
  servings: [label: string, grams: number][];
};

const CATALOGUE_SEED: CatalogueSeed[] = [
  { id: 'roti', name: 'Roti', alternateName: 'Chapati, whole wheat', category: 'breads', per100Grams: [300, 9, 52, 6], servings: [['1 medium roti', 40]] },
  { id: 'paratha', name: 'Plain paratha', category: 'breads', per100Grams: [330, 7, 45, 14], servings: [['1 paratha', 80]] },
  { id: 'naan', name: 'Naan', alternateName: 'Tandoori', category: 'breads', per100Grams: [290, 9, 50, 6], servings: [['1 naan', 90]] },
  { id: 'puri', name: 'Puri', category: 'breads', per100Grams: [380, 7, 45, 19], servings: [['1 puri', 25]] },
  { id: 'boiled-rice', name: 'Boiled rice', alternateName: 'Basmati', category: 'rice', per100Grams: [130, 2.7, 28, 0.3], servings: [['1 cup', 160], ['1 plate', 250]] },
  { id: 'chicken-biryani', name: 'Chicken biryani', category: 'rice', per100Grams: [190, 9, 23, 7], servings: [['1 plate', 300], ['1 cup', 180]] },
  { id: 'vegetable-pulao', name: 'Vegetable pulao', category: 'rice', per100Grams: [165, 3.5, 26, 5.5], servings: [['1 plate', 250]] },
  { id: 'chicken-karahi', name: 'Chicken karahi', category: 'curries', per100Grams: [180, 16, 4, 11], servings: [['1 plate', 250], ['1 bowl', 200]] },
  { id: 'chicken-korma', name: 'Chicken korma', category: 'curries', per100Grams: [200, 14, 6, 13.5], servings: [['1 bowl', 200]] },
  { id: 'beef-nihari', name: 'Beef nihari', category: 'curries', per100Grams: [170, 13, 5, 11], servings: [['1 bowl', 250]] },
  { id: 'aloo-gosht', name: 'Aloo gosht', category: 'curries', per100Grams: [140, 10, 7, 8], servings: [['1 bowl', 250]] },
  { id: 'palak-paneer', name: 'Palak paneer', category: 'curries', per100Grams: [150, 7, 6, 11], servings: [['1 bowl', 200]] },
  { id: 'daal-chana', name: 'Daal chana', category: 'lentils', per100Grams: [140, 7, 18, 4.5], servings: [['1 bowl', 200]] },
  { id: 'daal-masoor', name: 'Daal masoor', alternateName: 'Red lentils', category: 'lentils', per100Grams: [115, 7, 16, 2.8], servings: [['1 bowl', 200]] },
  { id: 'chana-masala', name: 'Cholay', alternateName: 'Chickpea curry', category: 'lentils', per100Grams: [160, 7, 22, 5], servings: [['1 bowl', 200]] },
  { id: 'chicken-tikka', name: 'Chicken tikka', category: 'grills', per100Grams: [165, 25, 3, 6], servings: [['1 leg piece', 150], ['1 breast piece', 180]] },
  { id: 'seekh-kabab', name: 'Seekh kabab', category: 'grills', per100Grams: [250, 18, 4, 18], servings: [['1 kabab', 50]] },
  { id: 'chapli-kabab', name: 'Chapli kabab', category: 'grills', per100Grams: [280, 17, 8, 20], servings: [['1 kabab', 100]] },
  { id: 'boiled-egg', name: 'Boiled egg', alternateName: 'Anda', category: 'breakfast', per100Grams: [155, 13, 1.1, 11], servings: [['1 egg', 50]] },
  { id: 'omelette', name: 'Desi omelette', category: 'breakfast', per100Grams: [190, 11, 2, 15], servings: [['2-egg omelette', 120]] },
  { id: 'halwa', name: 'Suji halwa', category: 'breakfast', per100Grams: [380, 4, 50, 18], servings: [['1 bowl', 100]] },
  { id: 'samosa', name: 'Aloo samosa', category: 'snacks', per100Grams: [260, 5, 30, 13.5], servings: [['1 samosa', 70]] },
  { id: 'pakora', name: 'Pakoras', category: 'snacks', per100Grams: [300, 7, 28, 18], servings: [['1 plate (6 pieces)', 120]] },
  { id: 'fruit-chaat', name: 'Fruit chaat', category: 'snacks', per100Grams: [70, 0.8, 17, 0.3], servings: [['1 bowl', 200]] },
  { id: 'banana', name: 'Banana', alternateName: 'Kela', category: 'fruits', per100Grams: [89, 1.1, 23, 0.3], servings: [['1 medium', 118]] },
  { id: 'mango', name: 'Mango', alternateName: 'Aam', category: 'fruits', per100Grams: [60, 0.8, 15, 0.4], servings: [['1 cup sliced', 165], ['1 whole', 300]] },
  { id: 'apple', name: 'Apple', alternateName: 'Saib', category: 'fruits', per100Grams: [52, 0.3, 14, 0.2], servings: [['1 medium', 180]] },
  { id: 'dahi', name: 'Plain yogurt', alternateName: 'Dahi', category: 'dairy', per100Grams: [61, 3.5, 4.7, 3.3], servings: [['1 cup', 245], ['1 small bowl', 120]] },
  { id: 'whole-milk', name: 'Whole milk', alternateName: 'Doodh', category: 'dairy', per100Grams: [61, 3.2, 4.8, 3.3], servings: [['1 glass', 250]] },
  { id: 'chai', name: 'Doodh patti chai', alternateName: 'With sugar', category: 'drinks', per100Grams: [60, 2, 8, 2.2], servings: [['1 cup', 200]] },
  { id: 'sweet-lassi', name: 'Sweet lassi', category: 'drinks', per100Grams: [90, 3, 14, 2.5], servings: [['1 glass', 300]] },
  { id: 'gulab-jamun', name: 'Gulab jamun', category: 'desserts', per100Grams: [330, 5, 50, 13], servings: [['1 piece', 40]] },
  { id: 'kheer', name: 'Kheer', alternateName: 'Rice pudding', category: 'desserts', per100Grams: [140, 4, 22, 4], servings: [['1 bowl', 150]] },
];

function buildCatalogueFood(seed: CatalogueSeed): Food {
  const [calories, proteinGrams, carbsGrams, fatGrams] = seed.per100Grams;
  const per100Grams: Nutrients = { calories, proteinGrams, carbsGrams, fatGrams };
  const servings = [...seed.servings, ['100 g', 100] as [string, number]].map(([label, grams], index) => ({
    id: `${seed.id}-serving-${index}`,
    label,
    grams,
    nutrients: roundNutrients(scaleNutrients(per100Grams, grams / 100)),
  }));
  return {
    id: seed.id,
    name: seed.name,
    alternateName: seed.alternateName,
    category: seed.category,
    source: 'catalogue',
    servings,
  };
}

export const FOOD_CATALOGUE: readonly Food[] = CATALOGUE_SEED.map(buildCatalogueFood);

export const CATALOGUE_CATEGORIES: readonly FoodCategory[] = [
  ...new Set(CATALOGUE_SEED.map((seed) => seed.category)),
];
