import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

type EffortLevel = "super_easy" | "easy" | "medium" | "full";

function inferEffortLevel(recipe: Record<string, unknown>): EffortLevel {
  let minutes = 0;
  const cookTime = typeof recipe.cook_time === "string" ? recipe.cook_time : "";
  const hourMatch = cookTime.match(/(\d+)\s*hour/i);
  const minMatch = cookTime.match(/(\d+)\s*min/i);
  if (hourMatch) minutes += parseInt(hourMatch[1], 10) * 60;
  if (minMatch) minutes += parseInt(minMatch[1], 10);

  const steps = Array.isArray(recipe.steps) ? recipe.steps.length : 0;
  const has = Array.isArray(recipe.ingredients_user_has) ? recipe.ingredients_user_has.length : 0;
  const missing = Array.isArray(recipe.missing_ingredients) ? recipe.missing_ingredients.length : 0;
  const ingredients = has + missing;

  let score = 0;

  if (minutes <= 15) score += 0;
  else if (minutes <= 30) score += 1;
  else if (minutes <= 60) score += 2;
  else score += 3;

  if (steps <= 3) score += 0;
  else if (steps <= 5) score += 1;
  else if (steps <= 7) score += 2;
  else score += 3;

  if (ingredients <= 5) score += 0;
  else if (ingredients <= 8) score += 1;
  else if (ingredients <= 12) score += 2;
  else score += 3;

  const avg = score / 3;
  if (avg < 0.67) return "super_easy";
  if (avg < 1.33) return "easy";
  if (avg < 2.0) return "medium";
  return "full";
}

const router = Router();

router.post("/recipes/generate", async (req, res) => {
  try {
    const { mode, ingredients, preferences, avoid, use_first, prioritize, effort_level, exclude_titles } = req.body as {
      mode: "ingredients" | "preferences";
      ingredients?: string;
      preferences?: string[];
      avoid?: string;
      use_first?: string;
      prioritize?: string;
      effort_level?: "super_easy" | "easy" | "medium" | "full";
      exclude_titles?: string[];
    };

    if (mode !== "ingredients" && mode !== "preferences") {
      res.status(400).json({ error: "Invalid mode. Must be 'ingredients' or 'preferences'." });
      return;
    }

    let userContext = "";
    if (mode === "ingredients" && ingredients) {
      userContext = `The user has these ingredients at home: ${ingredients}`;
    } else if (mode === "preferences" && preferences && preferences.length > 0) {
      userContext = `The user wants meals that are: ${preferences.join(", ")}`;
    } else {
      userContext = "The user wants some general dinner ideas.";
    }

    if (prioritize && prioritize.trim()) {
      userContext += `\n\nIMPORTANT: The user specifically wants to cook with these ingredients this week: ${prioritize.trim()}. Try to incorporate them into as many of the 3 recipes as reasonably possible — treat them as high-priority preferences, but it is okay to skip one if it genuinely does not fit any recipe well.`;
    }

    if (use_first && use_first.trim()) {
      userContext += `\n\nIMPORTANT: Prioritize recipes that use these ingredients before they go bad: ${use_first.trim()}. Try to feature them prominently in at least 1–2 of the 3 suggestions.`;
    }

    if (avoid && avoid.trim()) {
      userContext += `\n\nIMPORTANT: Do NOT suggest any recipes that contain or prominently feature: ${avoid.trim()}. Strictly avoid these in all 3 suggestions.`;
    }

    const effortInstructions: Record<string, string> = {
      super_easy: "EFFORT LEVEL — SUPER EASY: All 3 recipes must be extremely simple. Think one-pan meals, assembly-style dishes, or dump-and-heat cooking. Under 15 minutes total, 3–5 steps max, minimal chopping, very few ingredients, and almost no cleanup. Examples: quesadillas, wraps, simple pasta, scrambled eggs with toast.",
      easy: "EFFORT LEVEL — EASY: Keep all 3 recipes simple and low-stress. Straightforward weeknight dinners with familiar techniques, under 30 minutes, limited chopping, and easy cleanup. No complicated methods.",
      medium: "EFFORT LEVEL — MEDIUM: Recipes can involve moderate prep — some chopping, a few cooking steps, and up to 45–60 minutes total. A little more involved but still approachable for a weeknight.",
      full: "EFFORT LEVEL — FULL CAPACITY: The user is ready to cook tonight! Suggest more ambitious recipes — layered flavors, longer cook times, multiple components, more steps, richer techniques. Think braises, homemade sauces, or multi-component dishes.",
    };
    if (effort_level && effortInstructions[effort_level]) {
      userContext += `\n\n${effortInstructions[effort_level]}`;
    }

    if (exclude_titles && exclude_titles.length > 0) {
      userContext += `\n\nIMPORTANT — VARIETY: The user has already seen these recipes this session: ${exclude_titles.join(", ")}. Do NOT suggest any of these again, and do NOT suggest close variations (e.g. another meatloaf if meatloaf was shown, another skillet dish if a skillet was shown). Generate 3 meaningfully different meal concepts with different proteins, cooking methods, and flavor profiles than those listed.`;
    }

    const systemPrompt = `You are a warm, friendly meal planning assistant helping busy moms decide what to cook for dinner tonight. 
Your suggestions should be practical, comforting, and achievable on a weeknight.
Always respond with exactly 3 dinner ideas in valid JSON format.

Each recipe MUST have these exact fields:
- title: string (short, appealing name)
- why_it_matches: string (1-2 warm, encouraging sentences about why this is a great choice for tonight)
- cook_time: string (e.g., "25 minutes", "1 hour 30 minutes")
- ingredients_user_has: string[] (ingredients from what the user mentioned they have, with approximate quantities when known — e.g. "2 chicken breasts", "1 cup rice")
- missing_ingredients: string[] (ingredients the user needs to buy, ALWAYS include the quantity and unit — e.g. "2 onions", "1 tbsp olive oil", "3 cloves garlic", "1 lb ground beef", "1 can diced tomatoes". Never list just "onion" — always "1 onion" or "2 onions".)
- grocery_categories: object with optional keys: produce, protein, dairy, pantry, frozen, other - each is string[] (use the same quantity-included strings as missing_ingredients)
- steps: string[] (clear, simple step-by-step instructions, 5-8 steps)

Return ONLY a JSON object with this structure:
{
  "recipes": [
    {
      "title": "...",
      "why_it_matches": "...",
      "cook_time": "...",
      "ingredients_user_has": [...],
      "missing_ingredients": [...],
      "grocery_categories": {
        "produce": [...],
        "protein": [...],
        "dairy": [...],
        "pantry": [...],
        "frozen": [...],
        "other": [...]
      },
      "steps": [...]
    }
  ]
}

Be encouraging, warm, and practical. These are busy moms who need dinner on the table tonight!`;

    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContext },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      res.status(500).json({ error: "No response from AI" });
      return;
    }

    const parsed = JSON.parse(content) as { recipes: unknown[] };
    if (Array.isArray(parsed.recipes)) {
      parsed.recipes = parsed.recipes.map((r) => {
        const recipe = r as Record<string, unknown>;
        const el = effort_level ?? inferEffortLevel(recipe);
        return { ...recipe, effort_level: el };
      });
    }
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Error generating recipes");
    res.status(500).json({ error: "Failed to generate recipes. Please try again." });
  }
});

router.post("/ingredients/detect", async (req, res) => {
  try {
    const { image } = req.body as { image?: string };

    if (!image) {
      req.log.warn("Ingredient detect called with no image field");
      res.status(400).json({ error: "No image was received. Please try again." });
      return;
    }

    if (!image.startsWith("data:image/")) {
      req.log.warn({ prefix: image.slice(0, 30) }, "Ingredient detect received non-image data URL");
      res.status(400).json({ error: "The image format was not recognised. Please use a JPEG or PNG photo." });
      return;
    }

    const mimeMatch = image.match(/^data:(image\/[a-z+]+);base64,/);
    const mimeType = mimeMatch?.[1] ?? "unknown";
    const base64Length = image.length - (image.indexOf(",") + 1);
    const approxBytes = Math.round((base64Length * 3) / 4);
    req.log.info({ mimeType, approxKB: Math.round(approxBytes / 1024) }, "Ingredient detect: image received");

    const supportedTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
    if (!supportedTypes.includes(mimeType)) {
      req.log.warn({ mimeType }, "Ingredient detect: unsupported image type");
      res.status(400).json({
        error: `Image format "${mimeType}" is not supported. Please use a JPEG or PNG photo.`,
      });
      return;
    }

    if (approxBytes > 8 * 1024 * 1024) {
      req.log.warn({ approxBytes }, "Ingredient detect: image too large");
      res.status(400).json({ error: "The photo is too large. Please use a smaller or lower-quality image." });
      return;
    }

    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 2000,
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant that identifies food ingredients from photos of fridges, pantries, or countertops. " +
            "Your response MUST be valid JSON and nothing else — no markdown, no explanation. " +
            'Format: {"ingredients": ["item1", "item2", ...]} ' +
            "List each distinct ingredient as a simple name (e.g. 'chicken breast', 'broccoli', 'cheddar cheese'). " +
            "Only include actual food items that can be used in cooking. Aim for 5-20 ingredients. " +
            'If the image is not a food photo, return: {"ingredients": []}',
        },
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: image, detail: "low" },
            },
            {
              type: "text",
              text: 'What food ingredients can you see in this photo? Respond with only a JSON object: {"ingredients": [...]}',
            },
          ],
        },
      ],
    });

    const choice = response.choices[0];
    req.log.info(
      {
        finishReason: choice?.finish_reason,
        hasContent: !!choice?.message?.content,
        hasRefusal: !!(choice?.message as { refusal?: string } | undefined)?.refusal,
        hasToolCalls: !!(choice?.message?.tool_calls?.length),
        contentPreview: choice?.message?.content?.slice(0, 200) ?? null,
        refusalPreview: (choice?.message as { refusal?: string } | undefined)?.refusal?.slice(0, 200) ?? null,
      },
      "Ingredient detect: raw AI response"
    );

    const content = choice?.message?.content;
    if (!content) {
      const refusal = (choice?.message as { refusal?: string } | undefined)?.refusal;
      req.log.error({ finishReason: choice?.finish_reason, refusal }, "Ingredient detect: AI returned no content");
      res.status(500).json({ error: "No response from AI. Please try again." });
      return;
    }

    let ingredients: string[] = [];
    try {
      // Extract JSON from the response — model may wrap it in markdown fences
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : content;
      const parsed = JSON.parse(jsonStr) as { ingredients?: string[] };
      ingredients = parsed.ingredients ?? [];
    } catch (parseErr) {
      req.log.error({ parseErr, content }, "Ingredient detect: failed to parse AI JSON response");
      res.status(500).json({ error: "Couldn't parse the AI response. Please try again." });
      return;
    }

    req.log.info({ count: ingredients.length }, "Ingredient detect: success");
    res.json({ ingredients });
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    const message = (err as { message?: string })?.message;
    const errBody = (err as { error?: unknown })?.error;
    req.log.error(
      { status, message, errBody, err },
      "Error detecting ingredients — AI API call failed"
    );
    const clientMsg =
      status === 400
        ? "The image could not be processed by the AI. Try a smaller or clearer photo."
        : status === 429
          ? "Too many requests. Please wait a moment and try again."
          : "Something went wrong calling the AI. Please try again.";
    res.status(500).json({ error: clientMsg });
  }
});

export default router;
