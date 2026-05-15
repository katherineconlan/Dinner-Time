import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef } from "react";
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  LayoutAnimation,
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
import { useDetectIngredients, useGenerateRecipes } from "@workspace/api-client-react";

const PREFERENCES = [
  { label: "Quick", icon: "zap" as const },
  { label: "Healthy", icon: "heart" as const },
  { label: "Low Effort", icon: "moon" as const },
  { label: "Comfort Food", icon: "coffee" as const },
  { label: "Kid Friendly", icon: "smile" as const },
  { label: "Cheap", icon: "tag" as const },
  { label: "Pasta", icon: "wind" as const },
  { label: "Soup", icon: "droplet" as const },
  { label: "Salad", icon: "sun" as const },
];

const MORE_PREFERENCES = [
  { label: "Italian", icon: "globe" as const },
  { label: "Mexican", icon: "map-pin" as const },
  { label: "American Comfort", icon: "home" as const },
  { label: "BBQ", icon: "thermometer" as const },
  { label: "Mediterranean", icon: "anchor" as const },
  { label: "Treat Yourself", icon: "star" as const },
  { label: "Casserole", icon: "layers" as const },
  { label: "Sandwiches", icon: "minus" as const },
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
  const chevronAnim = useRef(new Animated.Value(0)).current;
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [scanError, setScanError] = React.useState<string | null>(null);
  const [moreExpanded, setMoreExpanded] = React.useState(false);

  const handleToggleMore = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    LayoutAnimation.configureNext({
      duration: 260,
      create: { type: "easeInEaseOut", property: "opacity" },
      update: { type: "easeInEaseOut" },
      delete: { type: "easeInEaseOut", property: "opacity" },
    });
    Animated.timing(chevronAnim, {
      toValue: moreExpanded ? 0 : 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
    setMoreExpanded((v) => !v);
  };

  const chevronRotate = chevronAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  // Optional refinement fields
  const [avoid, setAvoid] = React.useState("");
  const [useFirst, setUseFirst] = React.useState("");
  const [prioritize, setPrioritize] = React.useState("");

  const PRIORITIZE_CHIPS = ["chicken", "ground beef", "salmon", "pasta", "potatoes", "rice", "beans", "bacon"];

  const togglePrioritizeChip = (chip: string) => {
    setPrioritize((prev) => {
      const parts = prev.split(",").map((s) => s.trim()).filter(Boolean);
      if (parts.includes(chip)) {
        return parts.filter((p) => p !== chip).join(", ");
      }
      return parts.length ? `${parts.join(", ")}, ${chip}` : chip;
    });
  };

  // Pantry confirmation state
  const [detectedIngredients, setDetectedIngredients] = React.useState<string[]>([]);
  const [editingChipIdx, setEditingChipIdx] = React.useState<number | null>(null);
  const [newIngredientText, setNewIngredientText] = React.useState("");

  // Scanned image preview + retry state
  const [scannedImageUri, setScannedImageUri] = React.useState<string | null>(null);
  const [pendingImageUri, setPendingImageUri] = React.useState<string | null>(null);

  const { mutate: detectMutate, isPending: isScanning } = useDetectIngredients({
    mutation: {
      onSuccess: (data) => {
        const found = (data as { ingredients: string[] }).ingredients ?? [];
        setScanError(null);
        if (found.length === 0) {
          setScanError("No ingredients found — try a clearer photo or one taken closer to the food.");
          return;
        }
        setDetectedIngredients(found);
        setScannedImageUri(null);
        setPendingImageUri(null);
        if (Platform.OS !== "web")
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      },
      onError: (err: unknown) => {
        const status = (err as { status?: number })?.status;
        const apiMsg =
          (err as { data?: { error?: string } })?.data?.error ??
          (err as { payload?: { error?: string } })?.payload?.error ??
          (err as { message?: string })?.message ??
          "Unknown error";
        console.error("[Scan] Ingredient detection failed — HTTP status:", status, "message:", apiMsg, err);
        if (status === 429) {
          setScanError("Too many requests — please wait a moment and try again.");
        } else if (status === 400) {
          setScanError("The photo format wasn't accepted. Try a different photo.");
        } else if (status != null) {
          setScanError(`The scanner ran into a problem (${status}). Please try again.`);
        } else {
          setScanError(`Can't reach the server — check your connection and try again.\n\nDetail: ${apiMsg}`);
        }
      },
    },
  });

  const processAndDetect = async (uri: string) => {
    setScanError(null);
    try {
      const manipulated = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );
      if (!manipulated.base64) {
        setScanError("Couldn't read the photo data. Please try a different photo.");
        return;
      }
      detectMutate({ data: { image: `data:image/jpeg;base64,${manipulated.base64}` } });
    } catch (err) {
      console.error("[Scan] Image processing failed:", err);
      setScanError("Something went wrong preparing the photo. Please try again.");
    }
  };

  const handleRetry = () => {
    if (!pendingImageUri) return;
    if (Platform.OS !== "web") Haptics.selectionAsync();
    processAndDetect(pendingImageUri);
  };

  const handleScanPantry = async () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setScanError(null);

    const pickFrom = async (source: "camera" | "library") => {
      if (source === "camera") {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== "granted") {
          Alert.alert(
            "Camera access needed",
            "Allow camera access in Settings to take a photo of your fridge."
          );
          return;
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
          Alert.alert(
            "Photo access needed",
            "Allow photo access in Settings to choose a photo."
          );
          return;
        }
      }

      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({ quality: 1 })
          : await ImagePicker.launchImageLibraryAsync({
              quality: 1,
              mediaTypes: "images",
            });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];

      setScannedImageUri(asset.uri);
      setPendingImageUri(asset.uri);
      setDetectedIngredients([]);
      await processAndDetect(asset.uri);
    };

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Cancel", "Take Photo", "Choose from Library"],
          cancelButtonIndex: 0,
        },
        (idx) => {
          if (idx === 1) pickFrom("camera");
          if (idx === 2) pickFrom("library");
        }
      );
    } else {
      Alert.alert(
        "Scan your pantry",
        "Where would you like to get the photo from?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Take Photo", onPress: () => pickFrom("camera") },
          { text: "Choose from Library", onPress: () => pickFrom("library") },
        ]
      );
    }
  };

  const handleRemoveChip = (idx: number) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setDetectedIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleEditChip = (idx: number, value: string) => {
    setDetectedIngredients((prev) => {
      const next = [...prev];
      next[idx] = value;
      return next;
    });
  };

  const handleAddFromInput = () => {
    const trimmed = newIngredientText.trim();
    if (!trimmed) return;
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setDetectedIngredients((prev) => [...prev, trimmed]);
    setNewIngredientText("");
  };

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

    const avoidTrimmed = avoid.trim() || undefined;
    const useFirstTrimmed = useFirst.trim() || undefined;
    const prioritizeTrimmed = prioritize.trim() || undefined;

    if (mode === "ingredients") {
      mutate({ data: { mode: "ingredients", ingredients: ingredients.trim(), avoid: avoidTrimmed, use_first: useFirstTrimmed, prioritize: prioritizeTrimmed } });
    } else {
      mutate({ data: { mode: "preferences", preferences: selectedPreferences, avoid: avoidTrimmed, use_first: useFirstTrimmed, prioritize: prioritizeTrimmed } });
    }
  };

  const handleGenerateFromScan = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setErrorMsg(null);
    fadeAnim.setValue(0);

    const scannedList = detectedIngredients.filter((s) => s.trim()).join(", ");
    const combined = ingredients.trim()
      ? `${ingredients.trim()}, ${scannedList}`
      : scannedList;

    setIngredients(combined);
    setDetectedIngredients([]);
    setNewIngredientText("");

    const avoidTrimmed = avoid.trim() || undefined;
    const useFirstTrimmed = useFirst.trim() || undefined;
    const prioritizeTrimmed = prioritize.trim() || undefined;
    mutate({ data: { mode: "ingredients", ingredients: combined, avoid: avoidTrimmed, use_first: useFirstTrimmed, prioritize: prioritizeTrimmed } });
  };

  const canGenerate =
    mode === "ingredients"
      ? ingredients.trim().length > 0
      : selectedPreferences.length > 0;

  const topPad = Platform.OS === "web" ? 67 : insets.top + 14;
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
    scanBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 12,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.primary,
      backgroundColor: colors.secondary,
      alignSelf: "flex-start",
    },
    scanBtnText: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
    scanPreviewWrapper: {
      marginTop: 12,
      borderRadius: 14,
      overflow: "hidden",
      borderWidth: 1.5,
      borderColor: colors.border,
      position: "relative",
    },
    scanPreviewImage: {
      width: "100%",
      height: 160,
    },
    scanPreviewOverlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0,0,0,0.45)",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
    },
    scanPreviewOverlayText: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: "#FFFFFF",
    },
    scanErrorRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      marginTop: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: "#FEF2F2",
      borderWidth: 1,
      borderColor: "#FCA5A5",
    },
    scanErrorText: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: "#B91C1C",
      flex: 1,
      lineHeight: 18,
    },
    scanRetryBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 8,
      alignSelf: "flex-start",
      paddingVertical: 7,
      paddingHorizontal: 12,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: "#B91C1C",
      backgroundColor: "#FEF2F2",
    },
    scanRetryBtnText: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: "#B91C1C",
    },
    // Pantry confirmation panel
    confirmPanel: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1.5,
      borderColor: colors.success,
    },
    confirmHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 14,
    },
    confirmTitle: {
      fontSize: 15,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    confirmSubtitle: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
      marginLeft: 24,
      marginBottom: 12,
    },
    chipGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 16,
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 50,
      backgroundColor: colors.secondary,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
    },
    chipRemove: {
      width: 16,
      height: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    chipEditWrapper: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 50,
      borderWidth: 1.5,
      borderColor: colors.primary,
      backgroundColor: colors.secondary,
    },
    chipEditInput: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      minWidth: 80,
      padding: 0,
    },
    addRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 16,
    },
    addInput: {
      flex: 1,
      backgroundColor: colors.background,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 9,
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
    },
    addBtn: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    confirmDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginBottom: 16,
    },
    confirmGenerateBtn: {
      borderRadius: 14,
      overflow: "hidden",
      marginBottom: 10,
    },
    confirmGenerateBtnInner: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 15,
      gap: 8,
    },
    confirmGenerateBtnText: {
      fontSize: 15,
      fontFamily: "Inter_700Bold",
      color: "#FFFFFF",
    },
    dismissBtn: {
      alignItems: "center",
      paddingVertical: 6,
    },
    dismissText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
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
    moreToggle: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 14,
      alignSelf: "flex-start",
      paddingVertical: 4,
    },
    moreToggleText: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
    },
    morePrefGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    morePrefTag: {
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    morePrefTagText: {
      fontSize: 13,
    },
    optionalCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    optionalCardLabel: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.6,
      marginBottom: 14,
    },
    optionalFieldLabel: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      marginBottom: 8,
    },
    optionalInput: {
      backgroundColor: colors.background,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
    },
    optionalHelperText: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginBottom: 8,
      marginTop: -4,
    },
    prioritizeChips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 10,
    },
    prioritizeChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: colors.secondary,
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    prioritizeChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    prioritizeChipText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.tagInactiveText,
    },
    prioritizeChipTextActive: {
      color: colors.tagActiveText,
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
                Type what you have — or scan a photo of your fridge below
              </Text>

              <Pressable
                style={[styles.scanBtn, { opacity: isScanning ? 0.7 : 1 }]}
                onPress={isScanning ? undefined : handleScanPantry}
              >
                <Feather name="camera" size={14} color={colors.primary} />
                <Text style={styles.scanBtnText}>
                  {scannedImageUri ? "Choose a different photo" : "Scan fridge or pantry photo"}
                </Text>
              </Pressable>

              {scannedImageUri ? (
                <View style={styles.scanPreviewWrapper}>
                  <Image
                    source={{ uri: scannedImageUri }}
                    style={styles.scanPreviewImage}
                    resizeMode="cover"
                  />
                  {isScanning ? (
                    <View style={styles.scanPreviewOverlay}>
                      <ActivityIndicator size="large" color="#FFFFFF" />
                      <Text style={styles.scanPreviewOverlayText}>Analyzing your photo…</Text>
                    </View>
                  ) : null}
                </View>
              ) : isScanning ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 }}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={{ fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>
                    Analyzing your photo…
                  </Text>
                </View>
              ) : null}

              {scanError ? (
                <View>
                  <View style={styles.scanErrorRow}>
                    <Feather name="alert-circle" size={14} color="#B91C1C" />
                    <Text style={styles.scanErrorText}>{scanError}</Text>
                  </View>
                  {pendingImageUri ? (
                    <Pressable
                      style={({ pressed }) => [styles.scanRetryBtn, { opacity: pressed ? 0.75 : 1 }]}
                      onPress={handleRetry}
                      disabled={isScanning}
                    >
                      <Feather name="refresh-cw" size={13} color="#B91C1C" />
                      <Text style={styles.scanRetryBtnText}>Try again with same photo</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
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
                          { color: isActive ? "#FFFFFF" : colors.foreground },
                        ]}
                      >
                        {pref.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* More Ideas expander */}
              <Pressable style={styles.moreToggle} onPress={handleToggleMore}>
                <Text style={styles.moreToggleText}>More Ideas</Text>
                <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
                  <Feather name="chevron-down" size={15} color={colors.mutedForeground} />
                </Animated.View>
              </Pressable>

              {moreExpanded && (
                <View style={styles.morePrefGrid}>
                  {MORE_PREFERENCES.map((pref) => {
                    const isActive = selectedPreferences.includes(pref.label);
                    return (
                      <Pressable
                        key={pref.label}
                        style={({ pressed }) => [
                          styles.prefTag,
                          styles.morePrefTag,
                          {
                            backgroundColor: isActive
                              ? colors.primary
                              : colors.card,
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
                          size={13}
                          color={isActive ? "#FFFFFF" : colors.mutedForeground}
                        />
                        <Text
                          style={[
                            styles.prefTagText,
                            styles.morePrefTagText,
                            { color: isActive ? "#FFFFFF" : colors.foreground },
                          ]}
                        >
                          {pref.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </>
          )}
        </View>

        {/* Optional refinement fields */}
        <View style={styles.optionalCard}>
          <Text style={styles.optionalCardLabel}>Anything else to know?</Text>

          <Text style={styles.optionalFieldLabel}>
            <Feather name="slash" size={12} color={colors.mutedForeground} />
            {"  "}Anything to avoid?
          </Text>
          <TextInput
            style={styles.optionalInput}
            placeholder="onions, mushrooms, spicy food, visible vegetables"
            placeholderTextColor={colors.mutedForeground}
            value={avoid}
            onChangeText={setAvoid}
            returnKeyType="next"
          />

          <Text style={[styles.optionalFieldLabel, { marginTop: 14 }]}>
            <Feather name="clock" size={12} color={colors.mutedForeground} />
            {"  "}What should we use before it goes bad?
          </Text>
          <TextInput
            style={styles.optionalInput}
            placeholder="spinach, bananas, rotisserie chicken, half a bell pepper"
            placeholderTextColor={colors.mutedForeground}
            value={useFirst}
            onChangeText={setUseFirst}
            returnKeyType="next"
          />

          <Text style={[styles.optionalFieldLabel, { marginTop: 14 }]}>
            <Feather name="star" size={12} color={colors.mutedForeground} />
            {"  "}Ingredients to prioritize:
          </Text>
          <Text style={styles.optionalHelperText}>
            Tell us anything you specifically want to cook with this week.
          </Text>
          <TextInput
            style={styles.optionalInput}
            placeholder="chicken, salmon, fresh basil, ground turkey…"
            placeholderTextColor={colors.mutedForeground}
            value={prioritize}
            onChangeText={setPrioritize}
            returnKeyType="done"
          />
          <View style={styles.prioritizeChips}>
            {PRIORITIZE_CHIPS.map((chip) => {
              const parts = prioritize.split(",").map((s) => s.trim()).filter(Boolean);
              const active = parts.includes(chip);
              return (
                <Pressable
                  key={chip}
                  style={[styles.prioritizeChip, active && styles.prioritizeChipActive]}
                  onPress={() => togglePrioritizeChip(chip)}
                >
                  <Text style={[styles.prioritizeChipText, active && styles.prioritizeChipTextActive]}>
                    {chip}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Pantry Confirmation Panel */}
        {detectedIngredients.length > 0 && (
          <View style={styles.confirmPanel}>
            <View style={styles.confirmHeader}>
              <Feather name="check-circle" size={16} color={colors.success} />
              <Text style={styles.confirmTitle}>We found these ingredients</Text>
            </View>
            <Text style={styles.confirmSubtitle}>
              Tap a chip to edit · tap × to remove · add anything we missed
            </Text>

            {/* Chips */}
            <View style={styles.chipGrid}>
              {detectedIngredients.map((item, idx) =>
                editingChipIdx === idx ? (
                  <View key={idx} style={styles.chipEditWrapper}>
                    <TextInput
                      autoFocus
                      value={item}
                      onChangeText={(t) => handleEditChip(idx, t)}
                      onBlur={() => {
                        if (!item.trim()) handleRemoveChip(idx);
                        setEditingChipIdx(null);
                      }}
                      onSubmitEditing={() => setEditingChipIdx(null)}
                      style={styles.chipEditInput}
                      returnKeyType="done"
                    />
                  </View>
                ) : (
                  <Pressable
                    key={idx}
                    style={styles.chip}
                    onPress={() => setEditingChipIdx(idx)}
                  >
                    <Text style={styles.chipText}>{item}</Text>
                    <Pressable
                      style={styles.chipRemove}
                      onPress={() => handleRemoveChip(idx)}
                      hitSlop={8}
                    >
                      <Feather name="x" size={12} color={colors.mutedForeground} />
                    </Pressable>
                  </Pressable>
                )
              )}
            </View>

            {/* Add more input */}
            <View style={styles.addRow}>
              <TextInput
                style={styles.addInput}
                placeholder="Add a missing ingredient…"
                placeholderTextColor={colors.mutedForeground}
                value={newIngredientText}
                onChangeText={setNewIngredientText}
                onSubmitEditing={handleAddFromInput}
                returnKeyType="done"
              />
              <Pressable style={styles.addBtn} onPress={handleAddFromInput}>
                <Feather name="plus" size={16} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.confirmDivider} />

            {/* Generate from scanned list */}
            <Pressable
              style={[
                styles.confirmGenerateBtn,
                { opacity: isPending ? 0.7 : 1 },
              ]}
              onPress={isPending ? undefined : handleGenerateFromScan}
              disabled={isPending || detectedIngredients.length === 0}
            >
              <LinearGradient
                colors={["#C96640", "#A84E2C"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.confirmGenerateBtnInner}
              >
                {isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Feather name="send" size={16} color="#FFFFFF" />
                )}
                <Text style={styles.confirmGenerateBtnText}>
                  {isPending ? "Finding ideas…" : "Generate Meal Ideas"}
                </Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              style={styles.dismissBtn}
              onPress={() => {
                setDetectedIngredients([]);
                setNewIngredientText("");
              }}
            >
              <Text style={styles.dismissText}>Dismiss</Text>
            </Pressable>
          </View>
        )}

        {/* Generate Button (manual mode) */}
        {detectedIngredients.length === 0 && (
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
              colors={["#A8674F", "#8B4A37"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.generateBtnInner}
            >
              <Feather name="send" size={18} color="#FFFFFF" />
              <Text style={styles.generateBtnText}>Find Dinner Ideas</Text>
            </LinearGradient>
          </Pressable>
        )}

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
