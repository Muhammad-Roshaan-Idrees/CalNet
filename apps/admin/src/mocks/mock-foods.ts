import type { Food } from "@/features/foods/food-schema"
import { daysAgo } from "@/mocks/seeded-random"

type MockFoodRow = Omit<Food, "id" | "updatedAt">

/** Approximate values for common Pakistani dishes; replace with the verified catalogue import. */
const FOOD_ROWS: MockFoodRow[] = [
  { name: "Chapati", urduName: "چپاتی", category: "breads", servingLabel: "1 medium", servingGrams: 40, calories: 120, proteinGrams: 3.5, carbsGrams: 24, fatGrams: 1.2, status: "published" },
  { name: "Tandoori naan", urduName: "نان", category: "breads", servingLabel: "1 piece", servingGrams: 90, calories: 262, proteinGrams: 8.7, carbsGrams: 45, fatGrams: 5.1, status: "published" },
  { name: "Aloo paratha", urduName: "آلو پراٹھا", category: "breads", servingLabel: "1 piece", servingGrams: 120, calories: 300, proteinGrams: 6, carbsGrams: 40, fatGrams: 13, status: "published" },
  { name: "Puri", urduName: "پوری", category: "breads", servingLabel: "1 piece", servingGrams: 30, calories: 101, proteinGrams: 1.8, carbsGrams: 12, fatGrams: 5, status: "published" },
  { name: "Chicken biryani", urduName: "چکن بریانی", category: "rice", servingLabel: "1 plate", servingGrams: 300, calories: 490, proteinGrams: 24, carbsGrams: 58, fatGrams: 17, status: "published" },
  { name: "Beef pulao", urduName: "بیف پلاؤ", category: "rice", servingLabel: "1 plate", servingGrams: 280, calories: 460, proteinGrams: 22, carbsGrams: 55, fatGrams: 16, status: "published" },
  { name: "Plain boiled rice", urduName: "سادہ چاول", category: "rice", servingLabel: "1 cup", servingGrams: 160, calories: 205, proteinGrams: 4.3, carbsGrams: 45, fatGrams: 0.4, status: "published" },
  { name: "Matar pulao", urduName: "مٹر پلاؤ", category: "rice", servingLabel: "1 plate", servingGrams: 250, calories: 360, proteinGrams: 8, carbsGrams: 60, fatGrams: 9, status: "draft" },
  { name: "Chicken karahi", urduName: "چکن کڑاہی", category: "curries", servingLabel: "1 bowl", servingGrams: 250, calories: 420, proteinGrams: 32, carbsGrams: 8, fatGrams: 29, status: "published" },
  { name: "Mutton korma", urduName: "مٹن قورمہ", category: "curries", servingLabel: "1 bowl", servingGrams: 250, calories: 510, proteinGrams: 30, carbsGrams: 10, fatGrams: 39, status: "published" },
  { name: "Nihari", urduName: "نہاری", category: "curries", servingLabel: "1 bowl", servingGrams: 300, calories: 560, proteinGrams: 34, carbsGrams: 14, fatGrams: 41, status: "published" },
  { name: "Aloo gosht", urduName: "آلو گوشت", category: "curries", servingLabel: "1 bowl", servingGrams: 250, calories: 390, proteinGrams: 22, carbsGrams: 18, fatGrams: 26, status: "published" },
  { name: "Palak paneer", urduName: "پالک پنیر", category: "curries", servingLabel: "1 bowl", servingGrams: 200, calories: 280, proteinGrams: 13, carbsGrams: 9, fatGrams: 21, status: "draft" },
  { name: "Haleem", urduName: "حلیم", category: "curries", servingLabel: "1 bowl", servingGrams: 250, calories: 400, proteinGrams: 25, carbsGrams: 35, fatGrams: 17, status: "published" },
  { name: "Daal chana", urduName: "دال چنا", category: "lentils", servingLabel: "1 bowl", servingGrams: 200, calories: 260, proteinGrams: 13, carbsGrams: 34, fatGrams: 8, status: "published" },
  { name: "Daal mash", urduName: "دال ماش", category: "lentils", servingLabel: "1 bowl", servingGrams: 200, calories: 280, proteinGrams: 14, carbsGrams: 30, fatGrams: 11, status: "published" },
  { name: "Lobia", urduName: "لوبیا", category: "lentils", servingLabel: "1 bowl", servingGrams: 200, calories: 240, proteinGrams: 13, carbsGrams: 33, fatGrams: 6, status: "published" },
  { name: "Chana chaat", urduName: "چنا چاٹ", category: "lentils", servingLabel: "1 bowl", servingGrams: 180, calories: 220, proteinGrams: 10, carbsGrams: 32, fatGrams: 5.5, status: "draft" },
  { name: "Chicken tikka", urduName: "چکن تکہ", category: "bbq", servingLabel: "1 piece (leg)", servingGrams: 150, calories: 265, proteinGrams: 35, carbsGrams: 3, fatGrams: 12, status: "published" },
  { name: "Seekh kabab", urduName: "سیخ کباب", category: "bbq", servingLabel: "2 skewers", servingGrams: 120, calories: 300, proteinGrams: 21, carbsGrams: 4, fatGrams: 22, status: "published" },
  { name: "Chapli kabab", urduName: "چپلی کباب", category: "bbq", servingLabel: "1 piece", servingGrams: 110, calories: 320, proteinGrams: 18, carbsGrams: 8, fatGrams: 24, status: "published" },
  { name: "Samosa (aloo)", urduName: "سموسہ", category: "snacks", servingLabel: "1 piece", servingGrams: 60, calories: 160, proteinGrams: 3, carbsGrams: 18, fatGrams: 8.5, status: "published" },
  { name: "Pakora", urduName: "پکوڑا", category: "snacks", servingLabel: "5 pieces", servingGrams: 75, calories: 210, proteinGrams: 5, carbsGrams: 18, fatGrams: 13, status: "published" },
  { name: "Dahi bhalla", urduName: "دہی بھلے", category: "snacks", servingLabel: "1 plate", servingGrams: 200, calories: 290, proteinGrams: 10, carbsGrams: 40, fatGrams: 10, status: "draft" },
  { name: "Gulab jamun", urduName: "گلاب جامن", category: "sweets", servingLabel: "2 pieces", servingGrams: 80, calories: 300, proteinGrams: 4, carbsGrams: 46, fatGrams: 11, status: "published" },
  { name: "Kheer", urduName: "کھیر", category: "sweets", servingLabel: "1 bowl", servingGrams: 150, calories: 230, proteinGrams: 6, carbsGrams: 36, fatGrams: 7, status: "published" },
  { name: "Jalebi", urduName: "جلیبی", category: "sweets", servingLabel: "100 g", servingGrams: 100, calories: 380, proteinGrams: 3, carbsGrams: 65, fatGrams: 13, status: "published" },
  { name: "Lassi (sweet)", urduName: "میٹھی لسی", category: "drinks", servingLabel: "1 glass", servingGrams: 250, calories: 220, proteinGrams: 8, carbsGrams: 34, fatGrams: 6, status: "published" },
  { name: "Doodh patti chai", urduName: "دودھ پتی", category: "drinks", servingLabel: "1 cup", servingGrams: 200, calories: 120, proteinGrams: 4, carbsGrams: 16, fatGrams: 4.5, status: "published" },
  { name: "Rooh Afza with milk", urduName: "روح افزا دودھ", category: "drinks", servingLabel: "1 glass", servingGrams: 250, calories: 210, proteinGrams: 8, carbsGrams: 32, fatGrams: 6, status: "draft" },
  { name: "Mango (Chaunsa)", urduName: "آم", category: "fruits", servingLabel: "1 medium", servingGrams: 200, calories: 120, proteinGrams: 1.6, carbsGrams: 30, fatGrams: 0.8, status: "published" },
  { name: "Guava", urduName: "امرود", category: "fruits", servingLabel: "1 medium", servingGrams: 100, calories: 68, proteinGrams: 2.6, carbsGrams: 14, fatGrams: 1, status: "published" },
  { name: "Banana", urduName: "کیلا", category: "fruits", servingLabel: "1 medium", servingGrams: 118, calories: 105, proteinGrams: 1.3, carbsGrams: 27, fatGrams: 0.4, status: "published" },
]

export const mockFoods: Food[] = FOOD_ROWS.map((row, index) => ({
  ...row,
  id: `food_${String(index + 1).padStart(4, "0")}`,
  updatedAt: daysAgo(index % 21, index * 37),
}))
