import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface GroceryCategories {
  produce?: string[];
  protein?: string[];
  dairy?: string[];
  pantry?: string[];
  frozen?: string[];
  other?: string[];
}

export interface Recipe {
  title: string;
  why_it_matches: string;
  cook_time: string;
  effort_level?: "super_easy" | "easy" | "medium" | "full";
  effortLevel?: "Super Easy" | "Easy" | "Medium Effort" | "Full Capacity";
  isFavorite?: boolean;
  ingredients_user_has: string[];
  missing_ingredients: string[];
  grocery_categories: GroceryCategories;
  steps: string[];
}

const EFFORT_LEVEL_DISPLAY: Record<string, Recipe["effortLevel"]> = {
  super_easy: "Super Easy",
  easy: "Easy",
  medium: "Medium Effort",
  full: "Full Capacity",
};

export interface GroceryItem {
  id: string;
  name: string;
  category: string;
  checked: boolean;
}

export type DayName =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export const DAYS: DayName[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export type WeeklyPlan = Record<DayName, Recipe | null>;

interface RecipeContextValue {
  recipes: Recipe[];
  setRecipes: (recipes: Recipe[]) => void;
  groceryItems: GroceryItem[];
  addMissingIngredients: (ingredients: string[], categories: GroceryCategories) => void;
  addAllMissingIngredients: (recipes: Recipe[]) => void;
  toggleGroceryItem: (id: string) => void;
  removeGroceryItem: (id: string) => void;
  clearGroceryList: () => void;
  mode: "ingredients" | "preferences";
  setMode: (mode: "ingredients" | "preferences") => void;
  ingredients: string;
  setIngredients: (v: string) => void;
  selectedPreferences: string[];
  togglePreference: (pref: string) => void;
  savedMeals: Recipe[];
  saveRecipe: (recipe: Recipe) => void;
  unsaveRecipe: (title: string) => void;
  isRecipeSaved: (title: string) => boolean;
  favoriteRecipe: (recipe: Recipe) => void;
  unfavoriteRecipe: (title: string) => void;
  isRecipeFavorited: (title: string) => boolean;
  weeklyPlan: WeeklyPlan;
  assignMealToDay: (day: DayName, recipe: Recipe) => void;
  removeMealFromDay: (day: DayName) => void;
  clearWeeklyPlan: () => void;
  generateWeeklyGroceryList: () => void;
}

const RecipeContext = createContext<RecipeContextValue | null>(null);

const GROCERY_STORAGE_KEY = "@whats_for_dinner_grocery_list";
const SAVED_MEALS_KEY = "@whats_for_dinner_saved_meals";
const WEEKLY_PLAN_KEY = "@whats_for_dinner_weekly_plan";
const MODE_KEY = "@whats_for_dinner_mode";
const PREFERENCES_KEY = "@whats_for_dinner_preferences";

const EMPTY_PLAN: WeeklyPlan = {
  Monday: null,
  Tuesday: null,
  Wednesday: null,
  Thursday: null,
  Friday: null,
  Saturday: null,
  Sunday: null,
};

// ---------------------------------------------------------------------------
// Quantity-aware ingredient parsing and merging
// ---------------------------------------------------------------------------

// Maps every spelling variant to a canonical unit string used for comparison
// and display. Keeping the canonical form human-readable ("cup", "tbsp", etc.)
// avoids awkward output like "3.5 tablespoons".
const UNIT_CANONICAL: Record<string, string> = {
  tbsp: "tbsp", tablespoon: "tbsp", tablespoons: "tbsp",
  tsp: "tsp", teaspoon: "tsp", teaspoons: "tsp",
  cup: "cup", cups: "cup",
  lb: "lb", lbs: "lb", pound: "lb", pounds: "lb",
  oz: "oz", ounce: "oz", ounces: "oz",
  g: "g", gram: "g", grams: "g",
  kg: "kg", kilogram: "kg", kilograms: "kg",
  ml: "ml", milliliter: "ml", milliliters: "ml",
  l: "l", liter: "l", liters: "l",
  clove: "clove", cloves: "clove",
  slice: "slice", slices: "slice",
  piece: "piece", pieces: "piece",
  can: "can", cans: "can",
  bunch: "bunch", bunches: "bunch",
  stick: "stick", sticks: "stick",
  pkg: "pkg", package: "pkg", packages: "pkg",
  inch: "inch", inches: "inch",
};

interface ParsedIngredient {
  qty: number | null;
  unit: string | null;       // canonical unit or null
  baseName: string;          // normalized: lowercase, punctuation stripped
}

/** Normalize an ingredient name for comparison only (not display). */
function normalizeBaseName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[-–—]/g, " ")   // hyphens → space ("all-purpose" → "all purpose")
    .replace(/[^\w\s]/g, "")  // remove other punctuation
    .replace(/\s+/g, " ")
    .trim();
}

/** Parse a simple or fractional number token like "1/2", "3", "1.5". */
function parseFrac(s: string): number {
  if (s.includes("/")) {
    const [num, den] = s.split("/");
    return parseFloat(num) / parseFloat(den);
  }
  return parseFloat(s);
}

/**
 * Parse an ingredient string into quantity, canonical unit, and base name.
 * Handles:
 *   "2 cups chicken broth"
 *   "1 1/2 cups chicken broth"   ← mixed fraction
 *   "1/2 tsp salt"
 *   "3 large eggs"
 *   "salt"
 */
function parseIngredientString(raw: string): ParsedIngredient {
  const s = raw.trim();

  // Mixed fraction + unit: "1 1/2 cups flour"
  const mixedWithUnit = s.match(/^(\d+)\s+(\d+\/\d+)\s+([a-zA-Z]+)\s+(.+)$/);
  if (mixedWithUnit) {
    const qty = parseFloat(mixedWithUnit[1]) + parseFrac(mixedWithUnit[2]);
    const potentialUnit = mixedWithUnit[3].toLowerCase();
    const rest = mixedWithUnit[4];
    const canonical = UNIT_CANONICAL[potentialUnit];
    if (canonical) {
      return { qty, unit: canonical, baseName: normalizeBaseName(rest) };
    }
    return { qty, unit: null, baseName: normalizeBaseName(mixedWithUnit[3] + " " + rest) };
  }

  // Simple/fractional qty + unit: "1/2 cup flour", "2 tbsp oil", "1.5 lb chicken"
  const withUnit = s.match(/^(\d+(?:\/\d+)?(?:\.\d+)?)\s+([a-zA-Z]+)\s+(.+)$/);
  if (withUnit) {
    const qty = parseFrac(withUnit[1]);
    const potentialUnit = withUnit[2].toLowerCase();
    const rest = withUnit[3];
    const canonical = UNIT_CANONICAL[potentialUnit];
    if (canonical) {
      return { qty, unit: canonical, baseName: normalizeBaseName(rest) };
    }
    // Word is part of ingredient name ("2 large onions")
    return { qty, unit: null, baseName: normalizeBaseName(withUnit[2] + " " + rest) };
  }

  // Mixed fraction, no unit: "1 1/2 onions"
  const mixedPlain = s.match(/^(\d+)\s+(\d+\/\d+)\s+(.+)$/);
  if (mixedPlain) {
    const qty = parseFloat(mixedPlain[1]) + parseFrac(mixedPlain[2]);
    return { qty, unit: null, baseName: normalizeBaseName(mixedPlain[3]) };
  }

  // Plain count: "2 onions"
  const plain = s.match(/^(\d+(?:\.\d+)?)\s+(.+)$/);
  if (plain) {
    return { qty: parseFrac(plain[1]), unit: null, baseName: normalizeBaseName(plain[2]) };
  }

  return { qty: null, unit: null, baseName: normalizeBaseName(s) };
}

// Common fractions used for readable output, ordered by value descending
const DISPLAY_FRACTIONS: Array<[number, string]> = [
  [7 / 8, "7/8"],
  [3 / 4, "3/4"],
  [2 / 3, "2/3"],
  [5 / 8, "5/8"],
  [1 / 2, "1/2"],
  [3 / 8, "3/8"],
  [1 / 3, "1/3"],
  [1 / 4, "1/4"],
  [1 / 8, "1/8"],
];

/** Format a quantity number as a readable string ("3 1/2", "1/4", "2"). */
function formatQty(qty: number): string {
  if (qty <= 0) return String(qty);
  const whole = Math.floor(qty);
  const frac = qty - whole;

  if (frac < 0.01) return String(whole);

  // Find the closest common fraction within 2% tolerance
  for (const [val, str] of DISPLAY_FRACTIONS) {
    if (Math.abs(frac - val) < 0.02) {
      return whole > 0 ? `${whole} ${str}` : str;
    }
  }

  // Fall back to decimal, trimming trailing zeros
  const dec = qty.toFixed(2).replace(/\.?0+$/, "");
  return dec;
}

function formatIngredient(qty: number, unit: string | null, baseName: string): string {
  const qtyStr = formatQty(qty);
  if (unit) return `${qtyStr} ${unit} ${baseName}`;
  return `${qtyStr} ${baseName}`;
}

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

/**
 * Attempt to merge a new raw ingredient string into an existing list.
 * - Same base name + same unit (or both no unit) with known qty → combine.
 * - Same base name, no qty on either side → deduplicate (skip).
 * - Otherwise → add as separate entry.
 */
function mergeOrAdd(
  existing: GroceryItem[],
  rawName: string,
  category: string
): GroceryItem[] {
  const incoming = parseIngredientString(rawName);

  // Look for a combineable match: same baseName, same unit, both have numeric qty
  if (incoming.qty !== null) {
    const matchIdx = existing.findIndex((g) => {
      const ep = parseIngredientString(g.name);
      return (
        ep.baseName === incoming.baseName &&
        ep.unit === incoming.unit &&
        ep.qty !== null
      );
    });
    if (matchIdx >= 0) {
      const ep = parseIngredientString(existing[matchIdx].name);
      const combined = (ep.qty ?? 0) + incoming.qty;
      const updated = [...existing];
      updated[matchIdx] = {
        ...existing[matchIdx],
        name: formatIngredient(combined, ep.unit, ep.baseName),
      };
      return updated;
    }
  } else {
    // No quantity — deduplicate by base name only
    const duplicate = existing.some(
      (g) => parseIngredientString(g.name).baseName === incoming.baseName
    );
    if (duplicate) return existing;
  }

  return [
    ...existing,
    { id: generateId(), name: rawName, category, checked: false },
  ];
}

// ---------------------------------------------------------------------------
// Category lookup — strips quantity from both the item and category entries
// ---------------------------------------------------------------------------

function categoryForItem(item: string, categories: GroceryCategories): string {
  const baseName = parseIngredientString(item).baseName;
  const cats: Array<[string, string[] | undefined]> = [
    ["Produce", categories.produce],
    ["Protein", categories.protein],
    ["Dairy", categories.dairy],
    ["Pantry", categories.pantry],
    ["Frozen", categories.frozen],
    ["Other", categories.other],
  ];
  for (const [label, items] of cats) {
    if (items?.some((i) => parseIngredientString(i).baseName === baseName)) {
      return label;
    }
  }
  return "Other";
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function RecipeProvider({ children }: { children: React.ReactNode }) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [savedMeals, setSavedMeals] = useState<Recipe[]>([]);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan>({ ...EMPTY_PLAN });
  const [mode, setMode] = useState<"ingredients" | "preferences">("ingredients");
  const [ingredients, setIngredients] = useState("");
  const [selectedPreferences, setSelectedPreferences] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(GROCERY_STORAGE_KEY).then((data) => {
      if (data) {
        try { setGroceryItems(JSON.parse(data) as GroceryItem[]); } catch { /* ignore */ }
      }
    });
    AsyncStorage.getItem(SAVED_MEALS_KEY).then((data) => {
      if (data) {
        try { setSavedMeals(JSON.parse(data) as Recipe[]); } catch { /* ignore */ }
      }
    });
    AsyncStorage.getItem(WEEKLY_PLAN_KEY).then((data) => {
      if (data) {
        try { setWeeklyPlan({ ...EMPTY_PLAN, ...(JSON.parse(data) as WeeklyPlan) }); } catch { /* ignore */ }
      }
    });
    AsyncStorage.getItem(MODE_KEY).then((data) => {
      if (data === "ingredients" || data === "preferences") {
        setMode(data);
      }
    });
    AsyncStorage.getItem(PREFERENCES_KEY).then((data) => {
      if (data) {
        try { setSelectedPreferences(JSON.parse(data) as string[]); } catch { /* ignore */ }
      }
    });
  }, []);

  const persistGrocery = useCallback((items: GroceryItem[]) => {
    setGroceryItems(items);
    AsyncStorage.setItem(GROCERY_STORAGE_KEY, JSON.stringify(items));
  }, []);

  const addMissingIngredients = useCallback(
    (newIngredients: string[], cats: GroceryCategories) => {
      setGroceryItems((prev) => {
        let updated = [...prev];
        for (const item of newIngredients) {
          updated = mergeOrAdd(updated, item, categoryForItem(item, cats));
        }
        AsyncStorage.setItem(GROCERY_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const addAllMissingIngredients = useCallback(
    (allRecipes: Recipe[]) => {
      setGroceryItems((prev) => {
        let updated = [...prev];
        for (const recipe of allRecipes) {
          for (const item of recipe.missing_ingredients) {
            updated = mergeOrAdd(
              updated,
              item,
              categoryForItem(item, recipe.grocery_categories)
            );
          }
        }
        AsyncStorage.setItem(GROCERY_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const toggleGroceryItem = useCallback(
    (id: string) => {
      setGroceryItems((prev) => {
        const updated = prev.map((item) =>
          item.id === id ? { ...item, checked: !item.checked } : item
        );
        AsyncStorage.setItem(GROCERY_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const removeGroceryItem = useCallback(
    (id: string) => {
      setGroceryItems((prev) => {
        const updated = prev.filter((item) => item.id !== id);
        AsyncStorage.setItem(GROCERY_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const clearGroceryList = useCallback(() => {
    persistGrocery([]);
  }, [persistGrocery]);

  const persistMode = useCallback((m: "ingredients" | "preferences") => {
    setMode(m);
    AsyncStorage.setItem(MODE_KEY, m);
  }, []);

  const togglePreference = useCallback((pref: string) => {
    setSelectedPreferences((prev) => {
      const updated = prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref];
      AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const saveRecipe = useCallback((recipe: Recipe) => {
    setSavedMeals((prev) => {
      if (prev.some((r) => r.title === recipe.title)) return prev;
      const derivedEffortLevel =
        recipe.effortLevel ??
        (recipe.effort_level ? EFFORT_LEVEL_DISPLAY[recipe.effort_level] : undefined);
      const mealToSave: Recipe = derivedEffortLevel
        ? { ...recipe, effortLevel: derivedEffortLevel }
        : recipe;
      console.log(
        `[saveRecipe] title="${mealToSave.title}" effort_level="${mealToSave.effort_level ?? "none"}" effortLevel="${mealToSave.effortLevel ?? "none"}"`
      );
      const updated = [mealToSave, ...prev];
      AsyncStorage.setItem(SAVED_MEALS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const unsaveRecipe = useCallback((title: string) => {
    setSavedMeals((prev) => {
      const updated = prev.filter((r) => r.title !== title);
      AsyncStorage.setItem(SAVED_MEALS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const isRecipeSaved = useCallback(
    (title: string) => savedMeals.some((r) => r.title === title),
    [savedMeals]
  );

  const favoriteRecipe = useCallback((recipe: Recipe) => {
    setSavedMeals((prev) => {
      const existingIdx = prev.findIndex((r) => r.title === recipe.title);
      if (existingIdx >= 0) {
        const updated = prev.map((r, i) =>
          i === existingIdx ? { ...r, isFavorite: true } : r
        );
        AsyncStorage.setItem(SAVED_MEALS_KEY, JSON.stringify(updated));
        return updated;
      }
      const derivedEffortLevel =
        recipe.effortLevel ??
        (recipe.effort_level ? EFFORT_LEVEL_DISPLAY[recipe.effort_level] : undefined);
      const mealToSave: Recipe = {
        ...(derivedEffortLevel ? { ...recipe, effortLevel: derivedEffortLevel } : recipe),
        isFavorite: true,
      };
      const updated = [mealToSave, ...prev];
      AsyncStorage.setItem(SAVED_MEALS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const unfavoriteRecipe = useCallback((title: string) => {
    setSavedMeals((prev) => {
      const updated = prev.map((r) =>
        r.title === title ? { ...r, isFavorite: false } : r
      );
      AsyncStorage.setItem(SAVED_MEALS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const isRecipeFavorited = useCallback(
    (title: string) => savedMeals.some((r) => r.title === title && r.isFavorite === true),
    [savedMeals]
  );

  const assignMealToDay = useCallback((day: DayName, recipe: Recipe) => {
    setWeeklyPlan((prev) => {
      const updated = { ...prev, [day]: recipe };
      AsyncStorage.setItem(WEEKLY_PLAN_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeMealFromDay = useCallback((day: DayName) => {
    setWeeklyPlan((prev) => {
      const updated = { ...prev, [day]: null };
      AsyncStorage.setItem(WEEKLY_PLAN_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearWeeklyPlan = useCallback(() => {
    setWeeklyPlan({ ...EMPTY_PLAN });
    AsyncStorage.setItem(WEEKLY_PLAN_KEY, JSON.stringify(EMPTY_PLAN));
  }, []);

  const generateWeeklyGroceryList = useCallback(() => {
    setGroceryItems((prev) => {
      let updated = [...prev];
      for (const day of DAYS) {
        const meal = weeklyPlan[day];
        if (!meal) continue;
        for (const item of meal.missing_ingredients) {
          updated = mergeOrAdd(
            updated,
            item,
            categoryForItem(item, meal.grocery_categories)
          );
        }
      }
      AsyncStorage.setItem(GROCERY_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, [weeklyPlan]);

  return (
    <RecipeContext.Provider
      value={{
        recipes,
        setRecipes,
        groceryItems,
        addMissingIngredients,
        addAllMissingIngredients,
        toggleGroceryItem,
        removeGroceryItem,
        clearGroceryList,
        mode,
        setMode: persistMode,
        ingredients,
        setIngredients,
        selectedPreferences,
        togglePreference,
        savedMeals,
        saveRecipe,
        unsaveRecipe,
        isRecipeSaved,
        favoriteRecipe,
        unfavoriteRecipe,
        isRecipeFavorited,
        weeklyPlan,
        assignMealToDay,
        removeMealFromDay,
        clearWeeklyPlan,
        generateWeeklyGroceryList,
      }}
    >
      {children}
    </RecipeContext.Provider>
  );
}

export function useRecipes() {
  const ctx = useContext(RecipeContext);
  if (!ctx) throw new Error("useRecipes must be used within RecipeProvider");
  return ctx;
}
