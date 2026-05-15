import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SavedMealCard } from "@/components/SavedMealCard";
import { useRecipes } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";

export default function SavedMealsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { savedMeals } = useRecipes();

  const topPad = Platform.OS === "web" ? 20 : insets.top;
  const bottomPad = Platform.OS === "web" ? 100 : insets.bottom + 100;

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: {
      paddingHorizontal: 16,
      paddingBottom: bottomPad,
    },
    header: {
      paddingTop: topPad + 32,
      paddingBottom: 24,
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
    countText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginBottom: 16,
    },
  });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Saved Meals</Text>
          <Text style={styles.headerSubtext}>
            Your favorite dinner ideas, all in one place.
          </Text>
        </View>

        {savedMeals.length === 0 ? (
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
        ) : (
          <>
            <Text style={styles.countText}>
              {savedMeals.length} saved {savedMeals.length === 1 ? "meal" : "meals"}
            </Text>
            {savedMeals.map((recipe, i) => (
              <SavedMealCard key={i} recipe={recipe} />
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}
