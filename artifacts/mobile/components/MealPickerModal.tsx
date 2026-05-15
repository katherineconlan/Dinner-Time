import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DayName, Recipe } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";

interface MealPickerModalProps {
  visible: boolean;
  day: DayName | null;
  savedMeals: Recipe[];
  onPick: (day: DayName, recipe: Recipe) => void;
  onClose: () => void;
}

export function MealPickerModal({
  visible,
  day,
  savedMeals,
  onPick,
  onClose,
}: MealPickerModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const styles = StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "flex-end",
    },
    sheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      maxHeight: "75%",
      paddingBottom: Platform.OS === "web" ? 24 : insets.bottom + 16,
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      alignSelf: "center",
      marginTop: 12,
      marginBottom: 4,
    },
    header: {
      paddingHorizontal: 20,
      paddingVertical: 16,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerTitle: {
      fontSize: 17,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    headerDay: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.primary,
      marginTop: 2,
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    list: {
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    mealRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    mealIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    mealInfo: { flex: 1 },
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
    emptyState: {
      alignItems: "center",
      paddingVertical: 40,
      paddingHorizontal: 24,
    },
    emptyTitle: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      textAlign: "center",
      marginTop: 14,
      marginBottom: 6,
    },
    emptySubtext: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
      lineHeight: 20,
    },
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View>
                <Text style={styles.headerTitle}>Choose a meal</Text>
                {day && <Text style={styles.headerDay}>{day}</Text>}
              </View>
              <Pressable
                style={({ pressed }) => [
                  styles.closeBtn,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
                onPress={onClose}
              >
                <Feather name="x" size={16} color={colors.mutedForeground} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
            >
              {savedMeals.length === 0 ? (
                <View style={styles.emptyState}>
                  <Feather name="bookmark" size={32} color={colors.border} />
                  <Text style={styles.emptyTitle}>No saved meals yet</Text>
                  <Text style={styles.emptySubtext}>
                    Save some dinner ideas from the Find Dinner tab first —
                    then you can add them to your week.
                  </Text>
                </View>
              ) : (
                savedMeals.map((meal, i) => (
                  <Pressable
                    key={i}
                    style={({ pressed }) => [
                      styles.mealRow,
                      { opacity: pressed ? 0.8 : 1 },
                    ]}
                    onPress={() => {
                      if (day) {
                        onPick(day, meal);
                        onClose();
                      }
                    }}
                  >
                    <View style={styles.mealIcon}>
                      <Feather name="coffee" size={18} color={colors.primary} />
                    </View>
                    <View style={styles.mealInfo}>
                      <Text style={styles.mealTitle}>{meal.title}</Text>
                      <Text style={styles.mealMeta}>
                        {meal.cook_time}
                        {meal.missing_ingredients.length > 0
                          ? ` · ${meal.missing_ingredients.length} items to grab`
                          : " · You have everything"}
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={18}
                      color={colors.border}
                    />
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
