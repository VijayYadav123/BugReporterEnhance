import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

export async function POST(req: NextRequest) {
    try {
        const { images, notes, groqApiKey } = await req.json();
        if (!images || !Array.isArray(images) || images.length === 0 || !groqApiKey) {
            return NextResponse.json({ error: "Missing data" }, { status: 400 });
        }

        const groq = new Groq({ apiKey: groqApiKey });

        console.log(`[AI] Starting analysis of ${images.length} screenshots...`);
        const response = await groq.chat.completions.create({
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text", text: `You are an expert QA Engineer. Analyze these ${images.length} screenshots of a software bug. 
              User notes: "${notes}"
              
              Please provide a detailed bug report in JSON format with the following keys:
              1. "title": A professional, concise bug title (max 60 chars).
              2. "description": A comprehensive description including context, observed behavior, and impact.
              3. "steps": An array of clear steps to reproduce the bug.
              4. "expected": What should have happened.
              5. "actual": What actually happened.
              
              Compose the 'description' field to include steps, expected/actual behavior in a readable markdown format for Jira.` },
                        ...images.map((img: string) => ({
                            type: "image_url" as const,
                            image_url: {
                                url: img,
                            },
                        })),
                    ],
                },
            ],
            model: "meta-llama/llama-4-scout-17b-16e-instruct",
            response_format: { type: "json_object" },
        });

        const content = response.choices[0].message.content;
        if (!content) throw new Error("AI returned empty analysis");

        try {
            const parsedData = JSON.parse(content);
            return NextResponse.json(parsedData);
        } catch (parseError) {
            console.error("JSON Parse Error:", content);
            throw new Error("AI returned invalid data format. Please try again.");
        }
    } catch (error: any) {
        console.error("Analysis Error:", error?.response?.data || error.message);
        const errorMessage = error?.response?.data?.error?.message || error.message || "Failed to analyze image with AI";
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}
