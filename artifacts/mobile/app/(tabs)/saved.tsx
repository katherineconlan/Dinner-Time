import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SavedMealCard } from "@/components/SavedMealCard";
import { Recipe, useRecipes } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";

const EFFORT_FILTERS: { label: string; value: string }[] = [
  { label: "All", value: "all" },
  { label: "Favorites", value: "favorites" },
  { label: "Super Easy", value: "super_easy" },
  { label: "Easy", value: "easy" },
  { label: "Medium Effort", value: "medium" },
  { label: "Full Capacity", value: "full" },
];

const HEART_ACTIVE = "#E11D48";

function matchesSearch(recipe: Recipe, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.toLowerCase();
  return (
    recipe.title.toLowerCase().includes(q) ||
    (recipe.ingredients_user_has ?? []).some((i) => i.toLowerCase().includes(q)) ||
    (recipe.missing_ingredients ?? []).some((i) => i.toLowerCase().includes(q)) ||
    (recipe.steps ?? []).some((s) => s.toLowerCase().includes(q)) ||
    (recipe.effortLevel?.toLowerCase().includes(q) ?? false)
  );
}

const EFFORT_CHIP_TO_LABEL: Record<string, string> = {
  super_easy: "Super Easy",
  easy: "Easy",
  medium: "Medium Effort",
  full: "Full Capacity",
};

function matchesFilter(recipe: Recipe, filter: string): boolean {
  if (filter === "all") return true;
  if (filter === "favorites") return recipe.isFavorite === true;
  if (!recipe.effortLevel) return false;
  return recipe.effortLevel === EFFORT_CHIP_TO_LABEL[filter];
}

export default function SavedMealsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { savedMeals } = useRecipes();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const topPad = Platform.OS === "web" ? 20 : insets.top;
  const bottomPad = Platform.OS === "web" ? 100 : insets.bottom + 100;

  const filteredMeals = useMemo(
    () =>
      savedMeals.filter(
        (r) => matchesSearch(r, searchQuery) && matchesFilter(r, activeFilter)
      ),
    [savedMeals, searchQuery, activeFilter]
  );

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: {
      paddingHorizontal: 16,
      paddingBottom: bottomPad,
    },
    header: {
      paddingTop: topPad + 32,
      paddingBottom: 20,
      alignItems: "center",
    },
    headerTitle: {
      fontSize: 30,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
      textAlign: "center",
      letterSpacing: -0.5,
    },
    headerSubtext: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
      marginTop: 5,
    },
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: Platform.OS === "ios" ? 12 : 8,
      gap: 10,
      marginBottom: 12,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      padding: 0,
    },
    filtersRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 16,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
    },
    chipText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
    },
    countText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginBottom: 16,
    },
    emptyState: {
      alignItems: "center",
      paddingVertical: 48,
      paddingHorizontal: 32,
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptyIcon: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 20,
    },
    emptyTitle: {
      fontSize: 18,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      textAlign: "center",
      marginBottom: 10,
    },
    emptySubtext: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
      lineHeight: 22,
    },
  });

  const hasMeals = savedMeals.length > 0;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Saved Meals</Text>
          <Text style={styles.headerSubtext}>
            Your favorite dinner ideas, all in one place.
          </Text>
        </View>

        {hasMeals && (
          <>
            <View style={styles.searchBar}>
              <Feather name="search" size={16} color={colors.mutedForeground} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search meals, ingredients..."
                placeholderTextColor="#C4A898"
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
                clearButtonMode="while-editing"
                autoCorrect={false}
              />
              {searchQuery.length > 0 && Platform.OS !== "ios" && (
                <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                  <Feather name="x" size={16} color={colors.mutedForeground} />
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersRow}
            >
              {EFFORT_FILTERS.map((f) => {
                const active = activeFilter === f.value;
                return (
                  <Pressable
                    key={f.value}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setActiveFilter(f.value)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.primaryForeground : colors.mutedForeground },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.countText}>
              {filteredMeals.length}{" "}
              {filteredMeals.length === 1 ? "meal" : "meals"}
              {activeFilter !== "all" || searchQuery
                ? " found"
                : " saved"}
            </Text>
          </>
        )}

        {!hasMeals ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Feather name="bookmark" size={30} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No saved meals yet</Text>
            <Text style={styles.emptySubtext}>
              When you find a dinner idea you love, tap the bookmark icon to
              save it here. It'll be waiting whenever you need it.
            </Text>
          </View>
        ) : filteredMeals.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Feather
                name={activeFilter === "favorites" ? "heart" : "search"}
                size={30}
                color={activeFilter === "favorites" ? "#E11D48" : colors.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {activeFilter === "favorites" ? "No favorites yet" : "No matches"}
            </Text>
            <Text style={styles.emptySubtext}>
              {activeFilter === "favorites"
                ? "Tap the heart icon on any saved meal to add it to your favorites."
                : "Try a different search or filter, or tap \"All\" to see everything."}
            </Text>
          </View>
        ) : (
          filteredMeals.map((recipe, i) => (
            <SavedMealCard key={recipe.title + i} recipe={recipe} />
          ))
        )}
      </ScrollView>
    </View>
  );
}
