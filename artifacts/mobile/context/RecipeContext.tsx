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
  ingredients_user_has: string[];
  missing_ingredients: string[];
  grocery_categories: GroceryCategories;
  steps: string[];
}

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

const KNOWN_UNITS = new Set([
  "tbsp", "tablespoon", "tablespoons",
  "tsp", "teaspoon", "teaspoons",
  "cup", "cups",
  "lb", "lbs", "pound", "pounds",
  "oz", "ounce", "ounces",
  "g", "gram", "grams",
  "kg", "kilogram", "kilograms",
  "ml", "milliliter", "milliliters",
  "l", "liter", "liters",
  "clove", "cloves",
  "slice", "slices",
  "piece", "pieces",
  "can", "cans",
  "bunch", "bunches",
  "stick", "sticks",
  "pkg", "package", "packages",
  "inch", "inches",
]);

interface ParsedIngredient {
  qty: number | null;
  unit: string | null;
  baseName: string; // lowercase, no leading quantity/unit
}

function parseFrac(s: string): number {
  if (s.includes("/")) {
    const parts = s.split("/");
    return parseFloat(parts[0]) / parseFloat(parts[1]);
  }
  return parseFloat(s);
}

function parseIngredientString(raw: string): ParsedIngredient {
  const s = raw.trim();

  // Try "1/2 cup flour" or "2 tbsp olive oil" or "1.5 lb chicken"
  const withUnit = s.match(/^(\d+(?:\/\d+)?(?:\.\d+)?)\s+([a-zA-Z]+)\s+(.+)$/);
  if (withUnit) {
    const qty = parseFrac(withUnit[1]);
    const potentialUnit = withUnit[2].toLowerCase();
    const rest = withUnit[3];
    if (KNOWN_UNITS.has(potentialUnit)) {
      return { qty, unit: potentialUnit, baseName: rest.toLowerCase().trim() };
    }
    // Unit word is actually part of the ingredient ("2 large onions")
    return {
      qty,
      unit: null,
      baseName: (withUnit[2] + " " + withUnit[3]).toLowerCase().trim(),
    };
  }

  // Try "2 onions"
  const plain = s.match(/^(\d+(?:\.\d+)?)\s+(.+)$/);
  if (plain) {
    return { qty: parseFrac(plain[1]), unit: null, baseName: plain[2].toLowerCase().trim() };
  }

  return { qty: null, unit: null, baseName: s.toLowerCase().trim() };
}

function formatIngredient(qty: number, unit: string | null, baseName: string): string {
  const qtyStr = qty % 1 === 0 ? String(qty) : qty.toFixed(2).replace(/\.?0+$/, "");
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

  const togglePreference = useCallback((pref: string) => {
    setSelectedPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  }, []);

  const saveRecipe = useCallback((recipe: Recipe) => {
    setSavedMeals((prev) => {
      if (prev.some((r) => r.title === recipe.title)) return prev;
      const updated = [recipe, ...prev];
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
        setMode,
        ingredients,
        setIngredients,
        selectedPreferences,
        togglePreference,
        savedMeals,
        saveRecipe,
        unsaveRecipe,
        isRecipeSaved,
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
