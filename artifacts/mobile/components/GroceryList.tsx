import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { GroceryItem, useRecipes } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";

const CATEGORY_ORDER = ["Produce", "Protein", "Dairy", "Pantry", "Frozen", "Other"];

export function GroceryList() {
  const colors = useColors();
  const { groceryItems, toggleGroceryItem, removeGroceryItem, clearGroceryList, recipes, addAllMissingIngredients } = useRecipes();

  const grouped = useMemo(() => {
    const map: Record<string, GroceryItem[]> = {};
    for (const item of groceryItems) {
      const cat = item.category || "Other";
      if (!map[cat]) map[cat] = [];
      map[cat].push(item);
    }
    return CATEGORY_ORDER.filter((cat) => map[cat]?.length > 0).map((cat) => ({
      category: cat,
      items: map[cat],
    }));
  }, [groceryItems]);

  const hasMissingIngredients = recipes.some(
    (r) => r.missing_ingredients.length > 0
  );

  const handleToggle = (id: string) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleGroceryItem(id);
  };

  const handleRemove = (id: string) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    removeGroceryItem(id);
  };

  const handleGenerateAll = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    addAllMissingIngredients(recipes);
  };

  const handleClear = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    clearGroceryList();
  };

  const styles = StyleSheet.create({
    container: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    headerLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    headerTitle: {
      fontSize: 18,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    countBadge: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    countText: {
      fontSize: 12,
      fontFamily: "Inter_700Bold",
      color: colors.primaryForeground,
    },
    clearBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    clearText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    generateAllBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.secondary,
      borderRadius: 12,
      padding: 12,
      gap: 8,
      marginBottom: 16,
    },
    generateAllText: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
    categoryLabel: {
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 8,
      marginTop: 4,
    },
    itemRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      gap: 12,
    },
    checkBox: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      alignItems: "center",
      justifyContent: "center",
    },
    itemText: {
      flex: 1,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
    },
    removeBtn: {
      padding: 4,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 2,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
      paddingVertical: 8,
    },
  });

  const uncheckedCount = groceryItems.filter((g) => !g.checked).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Feather name="shopping-cart" size={20} color={colors.primary} />
          <Text style={styles.headerTitle}>Grocery List</Text>
          {uncheckedCount > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{uncheckedCount}</Text>
            </View>
          )}
        </View>
        {groceryItems.length > 0 && (
          <Pressable style={styles.clearBtn} onPress={handleClear}>
            <Feather name="trash-2" size={14} color={colors.mutedForeground} />
            <Text style={styles.clearText}>Clear all</Text>
          </Pressable>
        )}
      </View>

      {hasMissingIngredients && recipes.length > 0 && (
        <Pressable
          style={({ pressed }) => [
            styles.generateAllBtn,
            { opacity: pressed ? 0.8 : 1 },
          ]}
          onPress={handleGenerateAll}
        >
          <Feather name="list" size={16} color={colors.primary} />
          <Text style={styles.generateAllText}>
            Generate grocery list for all 3 meals
          </Text>
        </Pressable>
      )}

      {groceryItems.length === 0 ? (
        <Text style={styles.emptyText}>
          Your grocery list will appear here once you save ingredients from a recipe.
        </Text>
      ) : (
        grouped.map(({ category, items }, catIdx) => (
          <View key={category}>
            {catIdx > 0 && <View style={styles.divider} />}
            <Text style={styles.categoryLabel}>{category}</Text>
            {items.map((item) => (
              <View key={item.id} style={styles.itemRow}>
                <Pressable
                  style={[
                    styles.checkBox,
                    {
                      borderColor: item.checked ? colors.success : colors.border,
                      backgroundColor: item.checked
                        ? colors.successLight
                        : "transparent",
                    },
                  ]}
                  onPress={() => handleToggle(item.id)}
                >
                  {item.checked && (
                    <Feather name="check" size={14} color={colors.success} />
                  )}
                </Pressable>
                <Text
                  style={[
                    styles.itemText,
                    {
                      color: item.checked
                        ? colors.mutedForeground
                        : colors.foreground,
                      textDecorationLine: item.checked ? "line-through" : "none",
                    },
                  ]}
                >
                  {item.name}
                </Text>
                <Pressable
                  style={styles.removeBtn}
                  onPress={() => handleRemove(item.id)}
                >
                  <Feather name="x" size={16} color={colors.mutedForeground} />
                </Pressable>
              </View>
            ))}
          </View>
        ))
      )}
    </View>
  );
}
