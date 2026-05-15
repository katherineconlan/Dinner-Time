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

function categoryForItem(item: string, categories: GroceryCategories): string {
  const cats: Array<[string, string[] | undefined]> = [
    ["Produce", categories.produce],
    ["Protein", categories.protein],
    ["Dairy", categories.dairy],
    ["Pantry", categories.pantry],
    ["Frozen", categories.frozen],
    ["Other", categories.other],
  ];
  for (const [label, items] of cats) {
    if (items?.some((i) => i.toLowerCase() === item.toLowerCase())) {
      return label;
    }
  }
  return "Other";
}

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
        const updated = [...prev];
        for (const item of newIngredients) {
          const exists = updated.some(
            (g) => g.name.toLowerCase() === item.toLowerCase()
          );
          if (!exists) {
            updated.push({
              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
              name: item,
              category: categoryForItem(item, cats),
              checked: false,
            });
          }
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
        const updated = [...prev];
        for (const recipe of allRecipes) {
          for (const item of recipe.missing_ingredients) {
            const exists = updated.some(
              (g) => g.name.toLowerCase() === item.toLowerCase()
            );
            if (!exists) {
              updated.push({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                name: item,
                category: categoryForItem(item, recipe.grocery_categories),
                checked: false,
              });
            }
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
      const updated = [...prev];
      for (const day of DAYS) {
        const meal = weeklyPlan[day];
        if (!meal) continue;
        for (const item of meal.missing_ingredients) {
          const exists = updated.some(
            (g) => g.name.toLowerCase() === item.toLowerCase()
          );
          if (!exists) {
            updated.push({
              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
              name: item,
              category: categoryForItem(item, meal.grocery_categories),
              checked: false,
            });
          }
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
