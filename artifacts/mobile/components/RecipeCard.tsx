import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Recipe, useRecipes } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";

interface RecipeCardProps {
  recipe: Recipe;
  index: number;
}

export function RecipeCard({ recipe, index }: RecipeCardProps) {
  const colors = useColors();
  const { addMissingIngredients, saveRecipe, unsaveRecipe, isRecipeSaved } = useRecipes();
  const [showSteps, setShowSteps] = useState(false);
  const [added, setAdded] = useState(false);
  const saved = isRecipeSaved(recipe.title);

  const handleToggleSave = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (saved) {
      unsaveRecipe(recipe.title);
    } else {
      saveRecipe(recipe);
    }
  };

  const handleAddToGrocery = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    addMissingIngredients(recipe.missing_ingredients, recipe.grocery_categories);
    setAdded(true);
  };

  const handleToggleSteps = () => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync();
    }
    setShowSteps((s) => !s);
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
    indexBadge: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 12,
      gap: 8,
      justifyContent: "space-between",
    },
    indexBadgeLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    saveBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
    },
    indexDot: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    indexText: {
      color: colors.primaryForeground,
      fontSize: 13,
      fontFamily: "Inter_700Bold",
    },
    cookTimeBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.secondary,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      gap: 4,
    },
    cookTimeText: {
      color: colors.primary,
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
    },
    title: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      marginBottom: 8,
      lineHeight: 26,
    },
    whyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      lineHeight: 21,
      marginBottom: 16,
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
      backgroundColor: added ? colors.successLight : colors.secondary,
      borderRadius: 12,
      padding: 12,
      gap: 8,
      marginTop: 4,
    },
    addGroceryBtnText: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
      color: added ? colors.success : colors.primary,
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
      <View style={styles.indexBadge}>
        <View style={styles.indexBadgeLeft}>
          <View style={styles.indexDot}>
            <Text style={styles.indexText}>{index + 1}</Text>
          </View>
          <View style={styles.cookTimeBadge}>
            <Feather name="clock" size={12} color={colors.primary} />
            <Text style={styles.cookTimeText}>{recipe.cook_time}</Text>
          </View>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: saved ? colors.secondary : "transparent",
              borderColor: saved ? colors.primary : colors.border,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
          onPress={handleToggleSave}
        >
          <Feather
            name="bookmark"
            size={16}
            color={saved ? colors.primary : colors.mutedForeground}
          />
        </Pressable>
      </View>

      <Text style={styles.title}>{recipe.title}</Text>
      <Text style={styles.whyText}>{recipe.why_it_matches}</Text>

      {recipe.ingredients_user_has.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>You already have</Text>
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
          {recipe.missing_ingredients.map((ing, i) => (
            <View key={i} style={styles.ingredientRow}>
              <Feather name="plus-circle" size={16} color={colors.warning} />
              <Text style={styles.ingredientText}>{ing}</Text>
            </View>
          ))}
          <Pressable
            style={({ pressed }) => [
              styles.addGroceryBtn,
              { opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={handleAddToGrocery}
            disabled={added}
          >
            <Feather
              name={added ? "check" : "shopping-cart"}
              size={16}
              color={added ? colors.success : colors.primary}
            />
            <Text style={styles.addGroceryBtnText}>
              {added ? "Added to grocery list" : "Add missing items to grocery list"}
            </Text>
          </Pressable>
        </>
      )}

      <View style={styles.divider} />
      <Pressable style={styles.stepsToggle} onPress={handleToggleSteps}>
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
  );
}
