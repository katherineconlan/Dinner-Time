import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { GroceryCategories, Recipe, useRecipes } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";

interface SavedMealCardProps {
  recipe: Recipe;
}

export function SavedMealCard({ recipe }: SavedMealCardProps) {
  const colors = useColors();
  const { unsaveRecipe, addMissingIngredients, favoriteRecipe, unfavoriteRecipe, isRecipeFavorited } = useRecipes();
  const favorited = isRecipeFavorited(recipe.title);
  const [expanded, setExpanded] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [added, setAdded] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(
    () => new Set(recipe.missing_ingredients.map((_, i) => i))
  );

  const handleToggleExpand = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setExpanded((e) => !e);
  };

  const handleUnsave = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    unsaveRecipe(recipe.title);
  };

  const handleToggleFavorite = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (favorited) {
      unfavoriteRecipe(recipe.title);
    } else {
      favoriteRecipe(recipe);
    }
  };

  const handleToggleItem = (idx: number) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const handleAddToGrocery = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const chosenIngredients = recipe.missing_ingredients.filter((_, i) =>
      selectedItems.has(i)
    );
    const chosenSet = new Set(chosenIngredients.map((s) => s.toLowerCase().trim()));

    const filteredCategories: GroceryCategories = {};
    const catKeys: (keyof GroceryCategories)[] = [
      "produce", "protein", "dairy", "pantry", "frozen", "other",
    ];
    for (const key of catKeys) {
      const items = recipe.grocery_categories[key];
      if (items && items.length > 0) {
        const filtered = items.filter((item) =>
          chosenSet.has(item.toLowerCase().trim())
        );
        if (filtered.length > 0) {
          filteredCategories[key] = filtered;
        }
      }
    }

    addMissingIngredients(chosenIngredients, filteredCategories);
    setAdded(true);
  };

  const noneSelected = selectedItems.size === 0;

  const styles = StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#3D2B1F",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
      overflow: "hidden",
    },
    headerPressable: {
      padding: 20,
      paddingBottom: expanded ? 0 : 20,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    titleArea: {
      flex: 1,
      marginRight: 12,
      minWidth: 0,
    },
    title: {
      fontSize: 18,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      lineHeight: 24,
      flexShrink: 1,
    },
    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 6,
    },
    cookTimeBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.secondary,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      gap: 4,
      alignSelf: "flex-start",
    },
    cookTimeText: {
      color: colors.primary,
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
    },
    rightActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    heartBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
    },
    unsaveBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: "#FEF2F2",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "#FECACA",
    },
    previewRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 10,
      gap: 8,
    },
    previewText: {
      flex: 1,
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      lineHeight: 19,
    },
    chevron: {
      flexShrink: 0,
    },
    expandedBody: {
      paddingHorizontal: 20,
      paddingBottom: 20,
    },
    whyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      lineHeight: 21,
      marginBottom: 14,
      marginTop: 12,
    },
    sectionTitle: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 8,
    },
    ingredientRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 6,
    },
    ingredientText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      flex: 1,
    },
    ingredientTextDeselected: {
      color: colors.mutedForeground,
      textDecorationLine: "line-through",
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 14,
    },
    addGroceryBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      padding: 12,
      gap: 8,
      marginTop: 4,
    },
    addGroceryBtnText: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
    },
    stepsToggle: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 4,
    },
    stepsToggleText: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
    stepRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 12,
    },
    stepNumber: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      marginTop: 1,
    },
    stepNumberText: {
      fontSize: 12,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    stepText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      lineHeight: 22,
      flex: 1,
    },
  });

  return (
    <View style={styles.card}>
      <Pressable
        style={({ pressed }) => [styles.headerPressable, { opacity: pressed ? 0.85 : 1 }]}
        onPress={handleToggleExpand}
      >
        <View style={styles.topRow}>
          <View style={styles.titleArea}>
            <Text style={styles.title}>{recipe.title}</Text>
            <View style={styles.metaRow}>
              <View style={styles.cookTimeBadge}>
                <Feather name="clock" size={12} color={colors.primary} />
                <Text style={styles.cookTimeText}>{recipe.cook_time}</Text>
              </View>
            </View>
          </View>
          <View style={styles.rightActions}>
            <Pressable
              style={({ pressed }) => [
                styles.heartBtn,
                {
                  backgroundColor: favorited ? "#FFF1F2" : "transparent",
                  borderColor: favorited ? "#E11D48" : colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
              onPress={handleToggleFavorite}
              hitSlop={8}
            >
              <Feather
                name="heart"
                size={16}
                color={favorited ? "#E11D48" : colors.mutedForeground}
              />
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.unsaveBtn, { opacity: pressed ? 0.7 : 1 }]}
              onPress={handleUnsave}
              hitSlop={8}
            >
              <Feather name="trash-2" size={16} color="#DC2626" />
            </Pressable>
          </View>
        </View>

        <View style={styles.previewRow}>
          <Text style={styles.previewText} numberOfLines={expanded ? undefined : 2}>
            {recipe.why_it_matches}
          </Text>
          <Feather
            style={styles.chevron}
            name={expanded ? "chevron-up" : "chevron-down"}
            size={18}
            color={colors.mutedForeground}
          />
        </View>
      </Pressable>

      {expanded && (
        <View style={styles.expandedBody}>
          {recipe.ingredients_user_has.length > 0 && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>Ingredients</Text>
              {recipe.ingredients_user_has.map((ing, i) => (
                <View key={i} style={styles.ingredientRow}>
                  <Feather name="check-circle" size={16} color={colors.success} />
                  <Text style={styles.ingredientText}>{ing}</Text>
                </View>
              ))}
            </>
          )}

          {recipe.missing_ingredients.length > 0 && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>You'll need</Text>

              {recipe.missing_ingredients.map((ing, i) => {
                const isChecked = selectedItems.has(i);
                return (
                  <Pressable
                    key={i}
                    style={({ pressed }) => [
                      styles.ingredientRow,
                      { opacity: pressed ? 0.7 : 1 },
                    ]}
                    onPress={() => handleToggleItem(i)}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        {
                          backgroundColor: isChecked ? colors.primary : "transparent",
                          borderColor: isChecked ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      {isChecked && (
                        <Feather name="check" size={13} color="#FFFFFF" />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.ingredientText,
                        !isChecked && styles.ingredientTextDeselected,
                      ]}
                    >
                      {ing}
                    </Text>
                  </Pressable>
                );
              })}

              <Pressable
                style={({ pressed }) => [
                  styles.addGroceryBtn,
                  {
                    backgroundColor: added
                      ? colors.successLight
                      : noneSelected
                      ? colors.muted
                      : colors.secondary,
                    opacity: pressed && !added && !noneSelected ? 0.8 : 1,
                  },
                ]}
                onPress={handleAddToGrocery}
                disabled={added || noneSelected}
              >
                <Feather
                  name={added ? "check" : "shopping-cart"}
                  size={16}
                  color={
                    added
                      ? colors.success
                      : noneSelected
                      ? colors.mutedForeground
                      : colors.primary
                  }
                />
                <Text
                  style={[
                    styles.addGroceryBtnText,
                    {
                      color: added
                        ? colors.success
                        : noneSelected
                        ? colors.mutedForeground
                        : colors.primary,
                    },
                  ]}
                >
                  {added
                    ? "Added to grocery list"
                    : noneSelected
                    ? "Select at least one item"
                    : "Add selected items to grocery list"}
                </Text>
              </Pressable>
            </>
          )}

          <View style={styles.divider} />
          <Pressable style={styles.stepsToggle} onPress={() => setShowSteps((s) => !s)}>
            <Text style={styles.stepsToggleText}>
              {showSteps ? "Hide instructions" : "Show instructions"}
            </Text>
            <Feather
              name={showSteps ? "chevron-up" : "chevron-down"}
              size={18}
              color={colors.primary}
            />
          </Pressable>

          {showSteps && (
            <View style={{ marginTop: 14 }}>
              {recipe.steps.map((step, i) => (
                <View key={i} style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{i + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}
