"use client";

import { useState, useEffect } from "react";
import { X, CheckCircle2, AlertCircle, ExternalLink, Link, Cpu, ShieldCheck, Globe, Zap, Settings as SettingsIcon } from "lucide-react";

interface SettingsProps {
    onClose: () => void;
}

export default function Settings({ onClose }: SettingsProps) {
    const [jiraUrl, setJiraUrl] = useState("");
    const [jiraApiKey, setJiraApiKey] = useState("");
    const [jiraEmail, setJiraEmail] = useState("");
    const [jiraProject, setJiraProject] = useState("VWO");
    const [jiraIssueType, setJiraIssueType] = useState("Bug");
    const [groqApiKey, setGroqApiKey] = useState("");

    const [isJiraTesting, setIsJiraTesting] = useState(false);
    const [jiraStatus, setJiraStatus] = useState<"idle" | "success" | "error">("idle");

    const [isGroqTesting, setIsGroqTesting] = useState(false);
    const [groqStatus, setGroqStatus] = useState<"idle" | "success" | "error">("idle");

    useEffect(() => {
        const saved = localStorage.getItem("bug-enhancer-settings");
        if (saved) {
            try {
                const data = JSON.parse(saved);
                setJiraUrl(data.jiraUrl || "");
                setJiraApiKey(data.jiraApiKey || "");
                setJiraEmail(data.jiraEmail || "");
                setJiraProject(data.jiraProject || "VWO");
                setJiraIssueType(data.jiraIssueType || "Bug");
                setGroqApiKey(data.groqApiKey || "");
            } catch (e) {
                console.error("Error loading settings", e);
            }
        }

        // Scroll lock
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "unset";
        };
    }, []);

    const saveSettings = () => {
        const data = {
            jiraUrl,
            jiraApiKey,
            jiraEmail,
            jiraProject,
            jiraIssueType,
            groqApiKey,
        };
        localStorage.setItem("bug-enhancer-settings", JSON.stringify(data));
        onClose();
    };

    const testJiraConnection = async () => {
        setIsJiraTesting(true);
        setJiraStatus("idle");
        try {
            const response = await fetch("/api/jira/test", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ jiraUrl, jiraApiKey, jiraEmail }),
            });
            if (response.ok) setJiraStatus("success");
            else setJiraStatus("error");
        } catch (e) {
            setJiraStatus("error");
        } finally {
            setIsJiraTesting(false);
        }
    };

    const testGroqConnection = async () => {
        setIsGroqTesting(true);
        setGroqStatus("idle");
        try {
            const response = await fetch("/api/groq/test", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ groqApiKey }),
            });
            if (response.ok) setGroqStatus("success");
            else setGroqStatus("error");
        } catch (e) {
            setGroqStatus("error");
        } finally {
            setIsGroqTesting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-8 overflow-hidden bg-slate-950/40 backdrop-blur-sm animate-in fade-in duration-300">
            <div
                className="absolute inset-0"
                onClick={onClose}
            />

            <div className="relative w-full max-w-4xl bg-white rounded-[2.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.15)] border border-slate-200/60 overflow-hidden flex flex-col max-h-[calc(100vh-4rem)] animate-in zoom-in-95 fade-in slide-in-from-bottom-5 duration-500">
                {/* Fixed Header */}
                <div className="flex-none p-8 md:p-10 border-b border-slate-100 bg-white/50 backdrop-blur-md z-10">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-11 h-11 bg-slate-900 rounded-2xl flex items-center justify-center">
                                <SettingsIcon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-slate-900 tracking-tight">System Configuration</h2>
                                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mt-1">Configure endpoints and secure keys</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-3 text-slate-300 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition-all duration-200 border border-transparent hover:border-slate-100"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-8 md:p-12 space-y-12 custom-scrollbar selection:bg-indigo-50">
                    {/* Jira Section */}
                    <div className="space-y-10 group/section">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-1.5 h-1.5 rounded-full bg-slate-300 group-focus-within/section:bg-indigo-500 transition-colors" />
                                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Jira Integration</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                {jiraStatus === "success" && <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100 uppercase tracking-widest flex items-center gap-1.5"><CheckCircle2 className="w-3 h-3" /> Connected</span>}
                                {jiraStatus === "error" && <span className="text-[9px] font-black text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-100 uppercase tracking-widest flex items-center gap-1.5"><AlertCircle className="w-3 h-3" /> Error</span>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Atlassian Domain</label>
                                <input
                                    type="text"
                                    placeholder="your-org.atlassian.net"
                                    className="w-full px-6 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-300 text-slate-800 placeholder-slate-300 transition-all font-bold text-sm"
                                    value={jiraUrl}
                                    onChange={(e) => setJiraUrl(e.target.value)}
                                />
                            </div>
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Admin Email</label>
                                <input
                                    type="email"
                                    placeholder="account@email.com"
                                    className="w-full px-6 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-300 text-slate-800 placeholder-slate-300 transition-all font-bold text-sm"
                                    value={jiraEmail}
                                    onChange={(e) => setJiraEmail(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">API Token</label>
                            <input
                                type="password"
                                placeholder="***************************"
                                className="w-full px-6 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-300 text-slate-800 placeholder-slate-300 transition-all font-bold text-sm tracking-widest"
                                value={jiraApiKey}
                                onChange={(e) => setJiraApiKey(e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Project Key</label>
                                <input
                                    type="text"
                                    placeholder="PROJ"
                                    className="w-full px-6 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-300 text-slate-800 placeholder-slate-300 transition-all font-black text-sm uppercase tracking-widest"
                                    value={jiraProject}
                                    onChange={(e) => setJiraProject(e.target.value.toUpperCase())}
                                />
                            </div>
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Issue Type</label>
                                <input
                                    type="text"
                                    placeholder="Bug"
                                    className="w-full px-6 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-300 text-slate-800 placeholder-slate-300 transition-all font-bold text-sm"
                                    value={jiraIssueType}
                                    onChange={(e) => setJiraIssueType(e.target.value)}
                                />
                            </div>
                        </div>

                        <button
                            onClick={testJiraConnection}
                            disabled={isJiraTesting}
                            className="w-full py-4 bg-slate-50 border border-slate-200 hover:border-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-900 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                            {isJiraTesting ? <div className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" /> : <Link className="w-3.5 h-3.5" />}
                            Run Integration Test
                        </button>
                    </div>

                    <div className="h-px bg-slate-100" />

                    {/* Groq Section */}
                    <div className="space-y-10 group/section">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-1.5 h-1.5 rounded-full bg-slate-300 group-focus-within/section:bg-blue-500 transition-colors" />
                                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">AI Intelligence Hub</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                {groqStatus === "success" && <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100 uppercase tracking-widest flex items-center gap-1.5"><CheckCircle2 className="w-3 h-3" /> Ready</span>}
                                {groqStatus === "error" && <span className="text-[9px] font-black text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-100 uppercase tracking-widest flex items-center gap-1.5"><AlertCircle className="w-3 h-3" /> Halted</span>}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Groq API Key</label>
                            <input
                                type="password"
                                placeholder="gsk_********************"
                                className="w-full px-6 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-300 text-slate-800 placeholder-slate-300 transition-all font-bold text-sm tracking-widest"
                                value={groqApiKey}
                                onChange={(e) => setGroqApiKey(e.target.value)}
                            />
                        </div>

                        <button
                            onClick={testGroqConnection}
                            disabled={isGroqTesting}
                            className="w-full py-4 bg-slate-50 border border-slate-200 hover:border-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-900 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                            {isGroqTesting ? <div className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
                            Validate AI Engine
                        </button>
                    </div>
                </div>

                {/* Fixed Footer */}
                <div className="flex-none p-8 md:p-10 border-t border-slate-100 bg-slate-50/50 backdrop-blur-md flex gap-4">
                    <button
                        onClick={saveSettings}
                        className="flex-1 py-5 bg-slate-900 hover:bg-black text-white rounded-[1.5rem] font-black text-[11px] tracking-[0.25em] uppercase shadow-xl shadow-slate-200 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
                    >
                        <Zap className="w-3.5 h-3.5" /> Commit Settings
                    </button>
                    <button
                        onClick={onClose}
                        className="px-8 md:px-12 py-5 bg-white border border-slate-200 text-slate-400 hover:text-slate-900 hover:border-slate-400 rounded-[1.5rem] font-black text-[11px] tracking-[0.25em] uppercase transition-all"
                    >
                        Dismiss
                    </button>
                </div>
            </div>
        </div>
    );
}
