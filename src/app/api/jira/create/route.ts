import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

export async function POST(req: NextRequest) {
    try {
        const { title, description, images, metadata, jiraUrl, jiraApiKey, jiraEmail, projectKey, issueType } = await req.json();

        const domain = jiraUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
        const auth = Buffer.from(`${jiraEmail}:${jiraApiKey}`).toString("base64");

        console.log(`[Jira] Creating issue for project ${projectKey} at ${domain}`);

        // Format metadata for description
        let finalDescription = description;
        if (metadata) {
            const metaBlock = `\n\n----\n*Diagnostic Information*\n* Browser: ${metadata.browser || "Unknown"}\n* OS: ${metadata.os || "Unknown"}\n* Screen: ${metadata.resolution || "Unknown"}\n* Timestamp: ${metadata.timestamp || new Date().toISOString()}`;
            finalDescription += metaBlock;
        }

        // 1. Create Issue
        const data = {
            fields: {
                project: { key: projectKey },
                summary: title,
                description: {
                    type: "doc",
                    version: 1,
                    content: [
                        {
                            type: "paragraph",
                            content: [{ type: "text", text: finalDescription }],
                        },
                    ],
                },
                issuetype: { name: issueType },
            },
        };

        const response = await axios.post(`https://${domain}/rest/api/3/issue`, data, {
            headers: {
                Authorization: `Basic ${auth}`,
                "Content-Type": "application/json",
                Accept: "application/json",
            },
        });

        const issueKey = response.data.key;

        // 2. Attach Images if present
        if (images && Array.isArray(images) && images.length > 0 && issueKey) {
            for (let i = 0; i < images.length; i++) {
                try {
                    const img = images[i];
                    // Remove base64 prefix
                    const base64Data = img.replace(/^data:image\/\w+;base64,/, "");
                    const buffer = Buffer.from(base64Data, "base64");

                    const formData = new FormData();
                    const blob = new Blob([buffer], { type: "image/png" });
                    formData.append("file", blob, `screenshot-${i + 1}.png`);

                    console.log(`[Jira] Attaching image ${i + 1} to issue ${issueKey} (Size: ${Math.round(buffer.length / 1024)}KB)`);
                    await axios.post(
                        `https://${domain}/rest/api/3/issue/${issueKey}/attachments`,
                        formData,
                        {
                            headers: {
                                Authorization: `Basic ${auth}`,
                                "X-Atlassian-Token": "no-check",
                                "Content-Type": "multipart/form-data",
                            },
                        }
                    );
                } catch (attachmentError: any) {
                    console.error(`Attachment Error (image ${i + 1}):`, attachmentError?.response?.data || attachmentError.message);
                }
            }
            console.log(`[Jira] All reachable images processed for issue ${issueKey}`);
        }

        return NextResponse.json({ success: true, key: issueKey });
    } catch (error: any) {
        console.error("JIRA Creation Error:", error?.response?.data || error.message);
        return NextResponse.json({ error: error?.response?.data || error.message }, { status: 500 });
    }
}
