import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

export async function POST(req: NextRequest) {
    try {
        const { groqApiKey } = await req.json();
        if (!groqApiKey) {
            return NextResponse.json({ error: "Missing API Key" }, { status: 400 });
        }

        const groq = new Groq({ apiKey: groqApiKey });

        // Use a simple text completion for initial validation to avoid vision-specific overhead
        await groq.chat.completions.create({
            messages: [{ role: "user", content: "hi" }],
            model: "llama-3.3-70b-versatile",
            max_tokens: 1,
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Groq Test Error:", error?.response?.data || error.message);
        const errorMessage = error?.response?.data?.error?.message || error.message || "Invalid API Key or Model access";
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}
