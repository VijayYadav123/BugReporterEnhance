import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

export async function POST(req: NextRequest) {
    try {
        const { jiraUrl, jiraApiKey, jiraEmail } = await req.json();
        if (!jiraUrl || !jiraApiKey || !jiraEmail) {
            return NextResponse.json({ error: "Missing JIRA details" }, { status: 400 });
        }

        const domain = jiraUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
        const auth = Buffer.from(`${jiraEmail}:${jiraApiKey}`).toString("base64");

        const response = await axios.get(`https://${domain}/rest/api/3/myself`, {
            headers: {
                Authorization: `Basic ${auth}`,
                Accept: "application/json",
            },
        });

        if (response.status === 200) {
            return NextResponse.json({ success: true });
        } else {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
    } catch (error: any) {
        console.error("JIRA Test Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
