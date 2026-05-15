import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Recipe, useRecipes } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";

interface SavedMealCardProps {
  recipe: Recipe;
}

export function SavedMealCard({ recipe }: SavedMealCardProps) {
  const colors = useColors();
  const { unsaveRecipe, addMissingIngredients } = useRecipes();
  const [showSteps, setShowSteps] = useState(false);
  const [added, setAdded] = useState(false);

  const handleUnsave = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    unsaveRecipe(recipe.title);
  };

  const handleAddToGrocery = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addMissingIngredients(recipe.missing_ingredients, recipe.grocery_categories);
    setAdded(true);
  };

  const styles = StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#3D2B1F",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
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
    },
    title: {
      fontSize: 18,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      lineHeight: 24,
    },
    cookTimeBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.secondary,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      gap: 4,
      marginTop: 6,
      alignSelf: "flex-start",
    },
    cookTimeText: {
      color: colors.primary,
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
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
    whyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      lineHeight: 21,
      marginBottom: 14,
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
      <View style={styles.topRow}>
        <View style={styles.titleArea}>
          <Text style={styles.title}>{recipe.title}</Text>
          <View style={styles.cookTimeBadge}>
            <Feather name="clock" size={12} color={colors.primary} />
            <Text style={styles.cookTimeText}>{recipe.cook_time}</Text>
          </View>
        </View>
        <Pressable style={({ pressed }) => [styles.unsaveBtn, { opacity: pressed ? 0.7 : 1 }]} onPress={handleUnsave}>
          <Feather name="trash-2" size={16} color="#DC2626" />
        </Pressable>
      </View>

      <Text style={styles.whyText}>{recipe.why_it_matches}</Text>

      {recipe.ingredients_user_has.length > 0 && (
        <>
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
          <Text style={styles.sectionTitle}>You may need</Text>
          {recipe.missing_ingredients.map((ing, i) => (
            <View key={i} style={styles.ingredientRow}>
              <Feather name="plus-circle" size={16} color={colors.warning} />
              <Text style={styles.ingredientText}>{ing}</Text>
            </View>
          ))}
          <Pressable
            style={({ pressed }) => [
              styles.addGroceryBtn,
              {
                backgroundColor: added ? colors.successLight : colors.secondary,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            onPress={handleAddToGrocery}
            disabled={added}
          >
            <Feather name={added ? "check" : "shopping-cart"} size={16} color={added ? colors.success : colors.primary} />
            <Text style={[styles.addGroceryBtnText, { color: added ? colors.success : colors.primary }]}>
              {added ? "Added to grocery list" : "Add missing items to list"}
            </Text>
          </Pressable>
        </>
      )}

      <View style={styles.divider} />
      <Pressable style={styles.stepsToggle} onPress={() => setShowSteps((s) => !s)}>
        <Text style={styles.stepsToggleText}>
          {showSteps ? "Hide instructions" : "Show instructions"}
        </Text>
        <Feather name={showSteps ? "chevron-up" : "chevron-down"} size={18} color={colors.primary} />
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
  );
}
