import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MealPickerModal } from "@/components/MealPickerModal";
import { DAYS, DayName, useRecipes } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";

const DAY_SHORT: Record<DayName, string> = {
  Monday: "MON",
  Tuesday: "TUE",
  Wednesday: "WED",
  Thursday: "THU",
  Friday: "FRI",
  Saturday: "SAT",
  Sunday: "SUN",
};

export default function PlannerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    weeklyPlan,
    assignMealToDay,
    removeMealFromDay,
    clearWeeklyPlan,
    savedMeals,
    generateWeeklyGroceryList,
    groceryItems,
  } = useRecipes();

  const [pickerDay, setPickerDay] = useState<DayName | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [generated, setGenerated] = useState(false);

  const groceryCardScale = useRef(new Animated.Value(1)).current;

  const handleGroceryCardPressIn = () => {
    Animated.spring(groceryCardScale, {
      toValue: 0.94,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const handleGroceryCardPressOut = () => {
    Animated.spring(groceryCardScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();
  };

  const handleGroceryCardPress = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(tabs)/grocery");
  };

  const mealsPlanned = DAYS.filter((d) => weeklyPlan[d] !== null).length;
  const totalMissing = DAYS.reduce((acc, d) => {
    const meal = weeklyPlan[d];
    return acc + (meal ? meal.missing_ingredients.length : 0);
  }, 0);

  const topPad = Platform.OS === "web" ? 20 : insets.top;
  const bottomPad = Platform.OS === "web" ? 100 : insets.bottom + 100;

  const handleDayPress = (day: DayName) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setPickerDay(day);
    setShowPicker(true);
    setGenerated(false);
  };

  const handleRemoveMeal = (day: DayName) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    removeMealFromDay(day);
    setGenerated(false);
  };

  const handleGenerateList = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    generateWeeklyGroceryList();
    setGenerated(true);
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingHorizontal: 16, paddingBottom: bottomPad },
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
    statsRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 20,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    statNumber: {
      fontSize: 26,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    statLabel: {
      fontSize: 12,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      textAlign: "center",
      marginTop: 2,
    },
    dayCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      marginBottom: 10,
      borderWidth: 1,
      overflow: "hidden",
    },
    dayCardPlanned: {
      borderColor: colors.primary,
    },
    dayCardEmpty: {
      borderColor: colors.border,
    },
    dayRow: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      gap: 14,
    },
    dayLabel: {
      width: 40,
      alignItems: "center",
    },
    dayShort: {
      fontSize: 11,
      fontFamily: "Inter_700Bold",
      letterSpacing: 1,
    },
    dayContent: { flex: 1 },
    mealTitle: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      lineHeight: 20,
    },
    mealMeta: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 3,
    },
    addPrompt: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    dayActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    removeBtn: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: "#FEF2F2",
      alignItems: "center",
      justifyContent: "center",
    },
    editBtn: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
    },
    addBtn: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
    },
    divider: { height: 1, backgroundColor: colors.border },
    missingIngBadge: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingBottom: 10,
      gap: 6,
    },
    missingText: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
      marginTop: 4,
    },
    sectionTitle: {
      fontSize: 16,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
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
    generateBtn: {
      borderRadius: 16,
      overflow: "hidden",
      marginTop: 16,
      marginBottom: 8,
    },
    generateBtnInner: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 18,
      gap: 10,
    },
    generateBtnText: {
      fontSize: 16,
      fontFamily: "Inter_700Bold",
      color: "#FFFFFF",
    },
    successCard: {
      backgroundColor: colors.successLight,
      borderRadius: 14,
      padding: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.success,
    },
    successText: {
      fontSize: 14,
      fontFamily: "Inter_500Medium",
      color: colors.success,
      flex: 1,
    },
    viewListBtn: {
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.primary,
      paddingVertical: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    viewListText: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
    noMealsHint: {
      backgroundColor: colors.warningLight,
      borderRadius: 14,
      padding: 14,
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      marginTop: 12,
      borderWidth: 1,
      borderColor: colors.warning,
    },
    hintText: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      flex: 1,
      lineHeight: 20,
    },
  });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>This Week</Text>
          <Text style={styles.headerSubtext}>
            Plan your dinners — shopping list ready in one tap.
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{mealsPlanned}</Text>
            <Text style={styles.statLabel}>Meals{"\n"}planned</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{7 - mealsPlanned}</Text>
            <Text style={styles.statLabel}>Days{"\n"}open</Text>
          </View>
          <Pressable
            onPress={handleGroceryCardPress}
            onPressIn={handleGroceryCardPressIn}
            onPressOut={handleGroceryCardPressOut}
          >
            <Animated.View
              style={[
                styles.statCard,
                {
                  transform: [{ scale: groceryCardScale }],
                  borderColor: colors.primary,
                  borderWidth: 1.5,
                },
              ]}
            >
              <Text style={styles.statNumber}>{totalMissing}</Text>
              <Text style={styles.statLabel}>Items{"\n"}to grab</Text>
              <Feather
                name="chevron-right"
                size={12}
                color={colors.primary}
                style={{ marginTop: 4, opacity: 0.7 }}
              />
            </Animated.View>
          </Pressable>
        </View>

        {/* Days */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your week</Text>
          {mealsPlanned > 0 && (
            <Pressable
              style={({ pressed }) => [
                styles.clearBtn,
                { opacity: pressed ? 0.7 : 1 },
              ]}
              onPress={() => {
                if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                clearWeeklyPlan();
                setGenerated(false);
              }}
            >
              <Feather name="trash-2" size={13} color={colors.mutedForeground} />
              <Text style={styles.clearText}>Clear week</Text>
            </Pressable>
          )}
        </View>

        {DAYS.map((day) => {
          const meal = weeklyPlan[day];
          return (
            <Pressable
              key={day}
              style={({ pressed }) => [
                styles.dayCard,
                meal ? styles.dayCardPlanned : styles.dayCardEmpty,
                { opacity: pressed ? 0.9 : 1 },
              ]}
              onPress={() => handleDayPress(day)}
            >
              <View style={styles.dayRow}>
                <View style={styles.dayLabel}>
                  <Text
                    style={[
                      styles.dayShort,
                      { color: meal ? colors.primary : colors.mutedForeground },
                    ]}
                  >
                    {DAY_SHORT[day]}
                  </Text>
                </View>

                <View style={styles.dayContent}>
                  {meal ? (
                    <Text style={styles.mealTitle} numberOfLines={2}>
                      {meal.title}
                    </Text>
                  ) : (
                    <Text style={styles.addPrompt}>Tap to add a meal</Text>
                  )}
                </View>

                <View style={styles.dayActions}>
                  {meal ? (
                    <>
                      <Pressable
                        style={({ pressed }) => [
                          styles.editBtn,
                          { opacity: pressed ? 0.7 : 1 },
                        ]}
                        onPress={() => handleDayPress(day)}
                      >
                        <Feather name="edit-2" size={14} color={colors.primary} />
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [
                          styles.removeBtn,
                          { opacity: pressed ? 0.7 : 1 },
                        ]}
                        onPress={() => handleRemoveMeal(day)}
                      >
                        <Feather name="x" size={14} color="#DC2626" />
                      </Pressable>
                    </>
                  ) : (
                    <Pressable
                      style={({ pressed }) => [
                        styles.addBtn,
                        { opacity: pressed ? 0.7 : 1 },
                      ]}
                      onPress={() => handleDayPress(day)}
                    >
                      <Feather name="plus" size={16} color={colors.primary} />
                    </Pressable>
                  )}
                </View>
              </View>

              {meal && meal.missing_ingredients.length > 0 && (
                <>
                  <View style={styles.divider} />
                  <View style={styles.missingIngBadge}>
                    <Feather name="shopping-cart" size={12} color={colors.mutedForeground} />
                    <Text style={styles.missingText}>
                      Need:{" "}
                      {meal.missing_ingredients.slice(0, 3).join(", ")}
                      {meal.missing_ingredients.length > 3
                        ? ` +${meal.missing_ingredients.length - 3} more`
                        : ""}
                    </Text>
                  </View>
                </>
              )}
            </Pressable>
          );
        })}

        {/* No saved meals hint */}
        {savedMeals.length === 0 && (
          <View style={styles.noMealsHint}>
            <Feather name="info" size={16} color={colors.warning} />
            <Text style={styles.hintText}>
              Save some dinner ideas from the{" "}
              <Text style={{ fontFamily: "Inter_600SemiBold" }}>
                Find Dinner
              </Text>{" "}
              tab first, then come back here to plan your week.
            </Text>
          </View>
        )}

        {/* Generate shopping list */}
        {mealsPlanned > 0 && (
          <>
            {generated ? (
              <>
                <View style={styles.successCard}>
                  <Feather name="check-circle" size={20} color={colors.success} />
                  <Text style={styles.successText}>
                    Weekly shopping list ready —{" "}
                    {groceryItems.length} item{groceryItems.length !== 1 ? "s" : ""} added
                  </Text>
                </View>
                <Pressable
                  style={({ pressed }) => [
                    styles.viewListBtn,
                    { opacity: pressed ? 0.8 : 1 },
                  ]}
                  onPress={() => router.push("/saved")}
                >
                  <Text style={styles.viewListText}>Go to Saved Meals</Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                style={({ pressed }) => [
                  styles.generateBtn,
                  { opacity: pressed ? 0.9 : 1 },
                ]}
                onPress={handleGenerateList}
              >
                <LinearGradient
                  colors={["#C96640", "#A84E2C"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.generateBtnInner}
                >
                  <Feather name="shopping-bag" size={18} color="#FFFFFF" />
                  <Text style={styles.generateBtnText}>
                    Generate weekly shopping list
                  </Text>
                </LinearGradient>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>

      <MealPickerModal
        visible={showPicker}
        day={pickerDay}
        savedMeals={savedMeals}
        onPick={(day, recipe) => {
          assignMealToDay(day, recipe);
          setGenerated(false);
        }}
        onClose={() => setShowPicker(false)}
      />
    </View>
  );
}
