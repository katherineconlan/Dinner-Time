import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.post("/recipes/generate", async (req, res) => {
  try {
    const { mode, ingredients, preferences } = req.body as {
      mode: "ingredients" | "preferences";
      ingredients?: string;
      preferences?: string[];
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

    const systemPrompt = `You are a warm, friendly meal planning assistant helping busy moms decide what to cook for dinner tonight. 
Your suggestions should be practical, comforting, and achievable on a weeknight.
Always respond with exactly 3 dinner ideas in valid JSON format.

Each recipe MUST have these exact fields:
- title: string (short, appealing name)
- why_it_matches: string (1-2 warm, encouraging sentences about why this is a great choice for tonight)
- cook_time: string (e.g., "25 minutes", "1 hour 30 minutes")
- ingredients_user_has: string[] (ingredients from what the user mentioned they have)
- missing_ingredients: string[] (additional ingredients needed, keep this short)
- grocery_categories: object with optional keys: produce, protein, dairy, pantry, frozen, other - each is string[]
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
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Error generating recipes");
    res.status(500).json({ error: "Failed to generate recipes. Please try again." });
  }
});

export default router;
