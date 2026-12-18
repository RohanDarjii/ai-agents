import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { getresturants } from "../public/api.js";

dotenv.config({
    path: fileURLToPath(
        new URL("../.env", import.meta.url)
    )
});

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Step 1: Declare the tool
const restaurantTool = {
    name: "getresturants",
    description: "Fetch restaurant names, locations, menus and prices from the fictional restaurant dataset."
};

// Step 2: Configure Gemini
const config = {
    systemInstruction: `
        You are a restaurant assistant.
        Use the restaurant tool for restaurant questions.
        Answer using the available restaurant data.
        Mention that the dataset is fictional.
    `,

    tools: [
        {
            functionDeclarations: [restaurantTool]
        }
    ]
};

// Step 3: User question
const contents = [
    {
        role: "user",
        parts: [
            {
                text: "which is the menu of Rhine Spice Kitchen?"
            }
        ]
    }
];

// Step 4: First LLM call
const interaction = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite",
    contents,
    config
});

// Step 5: Check if Gemini requested a tool
const functionCalls = interaction.functionCalls || [];

if (functionCalls.length > 0) {

    const functionResponses = [];

    for (const call of functionCalls) {

        if (call.name !== "getresturants") {
            throw new Error("Unknown tool");
        }

        // Step 6: Execute the actual function
        const result = await getresturants();

        functionResponses.push({
            functionResponse: {
                name: call.name,

                ...(call.id ? { id: call.id } : {}),

                response: {
                    restaurants: result
                }
            }
        });
    }

    // Step 7: Preserve model response and add tool results
    contents.push(interaction.candidates[0].content);

    contents.push({
        role: "user",
        parts: functionResponses
    });

    // Step 8: Second LLM call
    const finalResponse = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents,
        config
    });

    console.log(finalResponse.text);

} else {

    console.log(interaction.text);
}