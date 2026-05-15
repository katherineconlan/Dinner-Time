import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GroceryList } from "@/components/GroceryList";
import { RecipeCard } from "@/components/RecipeCard";
import { Recipe, useRecipes } from "@/context/RecipeContext";
import { useColors } from "@/hooks/useColors";
import { useGenerateRecipes } from "@workspace/api-client-react";

const PREFERENCES = [
  { label: "Quick", icon: "zap" as const },
  { label: "Healthy", icon: "heart" as const },
  { label: "Cheap", icon: "tag" as const },
  { label: "Comfort Food", icon: "coffee" as const },
  { label: "Kid Friendly", icon: "smile" as const },
  { label: "High Protein", icon: "activity" as const },
  { label: "Crockpot", icon: "clock" as const },
];

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    recipes,
    setRecipes,
    mode,
    setMode,
    ingredients,
    setIngredients,
    selectedPreferences,
    togglePreference,
    groceryItems,
  } = useRecipes();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const { mutate, isPending } = useGenerateRecipes({
    mutation: {
      onSuccess: (data) => {
        const result = data as { recipes: Recipe[] };
        setRecipes(result.recipes ?? []);
        setErrorMsg(null);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start();
      },
      onError: () => {
        setErrorMsg("Something went wrong. Please try again in a moment.");
      },
    },
  });

  const handleGenerate = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setErrorMsg(null);
    fadeAnim.setValue(0);

    if (mode === "ingredients") {
      mutate({ data: { mode: "ingredients", ingredients: ingredients.trim() } });
    } else {
      mutate({
        data: { mode: "preferences", preferences: selectedPreferences },
      });
    }
  };

  const canGenerate =
    mode === "ingredients"
      ? ingredients.trim().length > 0
      : selectedPreferences.length > 0;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom + 16;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingBottom: bottomPad + 16,
    },
    header: {
      paddingTop: topPad + 16,
      paddingBottom: 24,
      paddingHorizontal: 16,
      alignItems: "center",
    },
    headerTitle: {
      fontSize: 32,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
      textAlign: "center",
      letterSpacing: -0.5,
    },
    headerSubtext: {
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
      marginTop: 6,
      lineHeight: 22,
    },
    modeToggleContainer: {
      flexDirection: "row",
      backgroundColor: colors.muted,
      borderRadius: 14,
      padding: 4,
      marginBottom: 20,
    },
    modeTab: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    modeTabText: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    inputLabel: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      marginBottom: 10,
    },
    textInput: {
      backgroundColor: colors.background,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: colors.border,
      padding: 14,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      minHeight: 80,
      textAlignVertical: "top",
    },
    inputHint: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 8,
    },
    prefGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    prefTag: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 50,
      borderWidth: 1.5,
    },
    prefTagText: {
      fontSize: 14,
      fontFamily: "Inter_500Medium",
    },
    generateBtn: {
      borderRadius: 16,
      overflow: "hidden",
      marginBottom: 20,
    },
    generateBtnInner: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 18,
      gap: 10,
    },
    generateBtnText: {
      fontSize: 17,
      fontFamily: "Inter_700Bold",
      color: "#FFFFFF",
    },
    generateBtnDisabled: {
      opacity: 0.5,
    },
    emptyState: {
      alignItems: "center",
      paddingVertical: 32,
      paddingHorizontal: 24,
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    emptyTitle: {
      fontSize: 18,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      textAlign: "center",
      marginBottom: 8,
    },
    emptySubtext: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
      lineHeight: 21,
    },
    loadingCard: {
      alignItems: "center",
      paddingVertical: 40,
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    loadingText: {
      fontSize: 16,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginTop: 16,
      textAlign: "center",
    },
    loadingSubtext: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 6,
      textAlign: "center",
    },
    errorCard: {
      backgroundColor: "#FEF2F2",
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: "#FCA5A5",
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    errorText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: "#B91C1C",
      flex: 1,
    },
    generateMoreBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: colors.primary,
      paddingVertical: 14,
      gap: 8,
      marginBottom: 16,
    },
    generateMoreText: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
  });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>What's For Dinner?</Text>
          <Text style={styles.headerSubtext}>
            Simple meal ideas from what you already have.
          </Text>
        </View>

        {/* Mode Toggle */}
        <View style={styles.modeToggleContainer}>
          <Pressable
            style={[
              styles.modeTab,
              mode === "ingredients" && {
                backgroundColor: colors.card,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.08,
                shadowRadius: 4,
                elevation: 2,
              },
            ]}
            onPress={() => setMode("ingredients")}
          >
            <Text
              style={[
                styles.modeTabText,
                {
                  color:
                    mode === "ingredients"
                      ? colors.primary
                      : colors.mutedForeground,
                },
              ]}
            >
              By Ingredients
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.modeTab,
              mode === "preferences" && {
                backgroundColor: colors.card,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.08,
                shadowRadius: 4,
                elevation: 2,
              },
            ]}
            onPress={() => setMode("preferences")}
          >
            <Text
              style={[
                styles.modeTabText,
                {
                  color:
                    mode === "preferences"
                      ? colors.primary
                      : colors.mutedForeground,
                },
              ]}
            >
              By Preference
            </Text>
          </Pressable>
        </View>

        {/* Input Card */}
        <View style={styles.card}>
          {mode === "ingredients" ? (
            <>
              <Text style={styles.inputLabel}>
                What ingredients do you have?
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="chicken, rice, broccoli, cheese..."
                placeholderTextColor={colors.mutedForeground}
                value={ingredients}
                onChangeText={setIngredients}
                multiline
                numberOfLines={3}
                returnKeyType="done"
              />
              <Text style={styles.inputHint}>
                List anything in your fridge or pantry — AI will work its magic
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.inputLabel}>What sounds good tonight?</Text>
              <View style={styles.prefGrid}>
                {PREFERENCES.map((pref) => {
                  const isActive = selectedPreferences.includes(pref.label);
                  return (
                    <Pressable
                      key={pref.label}
                      style={({ pressed }) => [
                        styles.prefTag,
                        {
                          backgroundColor: isActive
                            ? colors.primary
                            : colors.secondary,
                          borderColor: isActive
                            ? colors.primary
                            : colors.border,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                      onPress={() => {
                        if (Platform.OS !== "web") Haptics.selectionAsync();
                        togglePreference(pref.label);
                      }}
                    >
                      <Feather
                        name={pref.icon}
                        size={14}
                        color={isActive ? "#FFFFFF" : colors.mutedForeground}
                      />
                      <Text
                        style={[
                          styles.prefTagText,
                          {
                            color: isActive ? "#FFFFFF" : colors.foreground,
                          },
                        ]}
                      >
                        {pref.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>

        {/* Generate Button */}
        <Pressable
          style={({ pressed }) => [
            styles.generateBtn,
            (!canGenerate || isPending) && styles.generateBtnDisabled,
            { opacity: pressed && canGenerate ? 0.9 : 1 },
          ]}
          onPress={handleGenerate}
          disabled={!canGenerate || isPending}
        >
          <LinearGradient
            colors={["#E07845", "#C85C2A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.generateBtnInner}
          >
            <Feather name="send" size={18} color="#FFFFFF" />
            <Text style={styles.generateBtnText}>Find Dinner Ideas</Text>
          </LinearGradient>
        </Pressable>

        {/* Error State */}
        {errorMsg && (
          <View style={styles.errorCard}>
            <Feather name="alert-circle" size={18} color="#B91C1C" />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {/* Loading State */}
        {isPending && (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Thinking up dinner ideas...</Text>
            <Text style={styles.loadingSubtext}>
              This usually takes about 10 seconds
            </Text>
          </View>
        )}

        {/* Empty State */}
        {!isPending && recipes.length === 0 && !errorMsg && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Feather name="sun" size={28} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>
              Let's figure out dinner together
            </Text>
            <Text style={styles.emptySubtext}>
              Tell me what's in your fridge or pick a vibe — I'll come up with
              three ideas that actually work for tonight.
            </Text>
          </View>
        )}

        {/* Recipe Results */}
        {!isPending && recipes.length > 0 && (
          <Animated.View style={{ opacity: fadeAnim }}>
            {recipes.map((recipe, i) => (
              <RecipeCard key={i} recipe={recipe} index={i} />
            ))}

            {/* Generate More Button */}
            <Pressable
              style={({ pressed }) => [
                styles.generateMoreBtn,
                { opacity: pressed ? 0.8 : 1 },
              ]}
              onPress={handleGenerate}
              disabled={isPending}
            >
              <Feather name="refresh-cw" size={16} color={colors.primary} />
              <Text style={styles.generateMoreText}>Generate More Ideas</Text>
            </Pressable>
          </Animated.View>
        )}

        {/* Grocery List - always visible */}
        {(recipes.length > 0 || groceryItems.length > 0) && <GroceryList />}
      </ScrollView>
    </View>
  );
}
