"use client";

import { useState, useEffect, useRef } from "react";
import { Bug, Settings as SettingsIcon, Image as ImageIcon, Send, History, ExternalLink, Trash2, CheckCircle2, AlertCircle, Sparkles, Command, ShieldCheck, Plus, X } from "lucide-react";
import { useDropzone } from "react-dropzone";
import Settings from "@/components/Settings";

interface Report {
    id: string;
    title: string;
    key: string;
    timestamp: string;
    url: string;
}

interface Toast {
    id: string;
    message: string;
    type: "success" | "error";
}

export default function Home() {
    const [showSettings, setShowSettings] = useState(false);
    const [screenshots, setScreenshots] = useState<File[]>([]);
    const [notes, setNotes] = useState("");
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [history, setHistory] = useState<Report[]>([]);
    const [toasts, setToasts] = useState<Toast[]>([]);

    useEffect(() => {
        const settings = localStorage.getItem("bug-enhancer-settings");
        if (!settings) setShowSettings(true);

        const savedHistory = localStorage.getItem("bug-enhancer-history");
        if (savedHistory) setHistory(JSON.parse(savedHistory));
    }, []);

    const addToast = (message: string, type: "success" | "error") => {
        const id = Math.random().toString(36).substring(7);
        setToasts((prev) => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 5000);
    };

    const saveToHistory = (title: string, key: string, jiraUrl: string) => {
        const newReport: Report = {
            id: Math.random().toString(36).substring(7),
            title,
            key,
            timestamp: new Date().toLocaleTimeString(),
            url: `https://${jiraUrl.replace(/\/$/, "")}/browse/${key}`,
        };
        const updated = [newReport, ...history].slice(0, 5);
        setHistory(updated);
        localStorage.setItem("bug-enhancer-history", JSON.stringify(updated));
    };

    const clearHistory = () => {
        setHistory([]);
        localStorage.removeItem("bug-enhancer-history");
        addToast("History cleared", "success");
    };

    const collectMetadata = () => {
        const ua = navigator.userAgent;
        let os = "Unknown OS";
        if (ua.indexOf("Win") !== -1) os = "Windows";
        if (ua.indexOf("Mac") !== -1) os = "MacOS";
        if (ua.indexOf("Linux") !== -1) os = "Linux";
        if (ua.indexOf("Android") !== -1) os = "Android";
        if (ua.indexOf("like Mac") !== -1) os = "iOS";

        return {
            browser: navigator.userAgent.split(" ").pop(),
            os,
            resolution: `${window.innerWidth}x${window.innerHeight}`,
            timestamp: new Date().toISOString(),
        };
    };

    const onDrop = (acceptedFiles: File[]) => {
        if (acceptedFiles && acceptedFiles.length > 0) {
            setScreenshots((prev) => [...prev, ...acceptedFiles]);
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { "image/*": [] },
        multiple: true,
    });

    const handleAnalyze = async () => {
        if (screenshots.length === 0) return;

        setIsAnalyzing(true);
        try {
            const settings = JSON.parse(localStorage.getItem("bug-enhancer-settings") || "{}");
            if (!settings.groqApiKey || !settings.jiraApiKey) {
                addToast("Please configure settings first", "error");
                setShowSettings(true);
                setIsAnalyzing(false);
                return;
            }

            const metadata = collectMetadata();

            const base64Images = await Promise.all(screenshots.map(file => {
                return new Promise<string>((resolve) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result as string);
                    reader.readAsDataURL(file);
                });
            }));

            const analyzeRes = await fetch("/api/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    images: base64Images,
                    notes,
                    groqApiKey: settings.groqApiKey
                }),
            });

            if (!analyzeRes.ok) {
                const errData = await analyzeRes.json();
                throw new Error(errData.error || "Analysis failed");
            }
            const { title, description } = await analyzeRes.json();

            const jiraRes = await fetch("/api/jira/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title,
                    description,
                    images: base64Images,
                    metadata,
                    jiraUrl: settings.jiraUrl,
                    jiraApiKey: settings.jiraApiKey,
                    jiraEmail: settings.jiraEmail,
                    projectKey: settings.jiraProject,
                    issueType: settings.jiraIssueType,
                }),
            });

            if (!jiraRes.ok) {
                const errData = await jiraRes.json();
                const jiraErr = typeof errData.error === 'string' ? errData.error : (errData.error?.message || "Failed to create ticket");
                throw new Error(jiraErr);
            }

            const { key } = await jiraRes.json();
            addToast(`Success! Issue ${key} created.`, "success");
            saveToHistory(title, key, settings.jiraUrl);
            setScreenshots([]);
            setNotes("");

        } catch (error: any) {
            console.error("Error:", error);
            addToast(error.message, "error");
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <main className="bg-slate-50 selection:bg-slate-900 selection:text-white p-6 md:p-12 lg:p-20 relative">
            {/* Ambient Depth */}
            <div className="absolute top-0 right-0 -mr-40 -mt-40 w-[500px] h-[500px] bg-slate-200/30 blur-[120px] rounded-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-40 -mb-40 w-[500px] h-[500px] bg-slate-200/30 blur-[120px] rounded-full pointer-events-none" />

            {/* Elite Toasts */}
            <div className="fixed top-12 right-12 z-[150] flex flex-col gap-4">
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        className={`px-8 py-5 rounded-[1.5rem] shadow-[0_20px_50px_-10px_rgba(0,0,0,0.1)] border flex items-center gap-4 animate-in slide-in-from-right-10 duration-500 backdrop-blur-2xl
                            ${toast.type === "success" ? "bg-white/90 border-emerald-100/50 text-emerald-900" : "bg-white/90 border-rose-100/50 text-rose-900"}`}
                    >
                        <div className={`p-2 rounded-xl ${toast.type === "success" ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"}`}>
                            {toast.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                        </div>
                        <span className="font-black text-sm tracking-tight">{toast.message}</span>
                    </div>
                ))}
            </div>

            <div className="mx-auto max-w-6xl relative">
                {/* Elite Header */}
                <header className="flex items-center justify-between mb-16 px-6">
                    <div className="flex items-center gap-6">
                        <div className="w-14 h-14 bg-slate-900 rounded-[1.25rem] shadow-2xl flex items-center justify-center group overflow-hidden relative active:scale-95 transition-transform duration-200">
                            <Bug className="w-6 h-6 text-white group-hover:scale-110 transition-transform duration-500" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-900 tracking-tighter leading-none italic uppercase">Bug Report <span className="text-slate-400 not-italic font-black">& Insert</span></h1>
                            <div className="flex items-center gap-3 mt-2.5">
                                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 bg-slate-100 px-3 py-1 rounded-full">v 1.2 Studio</span>
                                <div className="w-1 h-1 rounded-full bg-slate-300" />
                                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-500 flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live</span>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowSettings(true)}
                        className="px-8 py-4 bg-white border border-slate-200 hover:border-indigo-400 rounded-2xl text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 hover:text-indigo-600 transition-all duration-300 shadow-sm flex items-center gap-3 active:scale-95 group"
                    >
                        <SettingsIcon className="w-4 h-4 group-hover:rotate-180 transition-transform duration-700" /> Settings
                    </button>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                    {/* Primary Flow (Left) */}
                    <div className="lg:col-span-8 space-y-12">
                        {/* Elite Dropzone */}
                        <div
                            {...getRootProps()}
                            className={`relative group h-[520px] rounded-[3.5rem] transition-all duration-700 ease-out p-4
                                ${isDragActive ? 'bg-indigo-600 scale-[0.98]' : 'bg-white shadow-[0_40px_100px_-20px_rgba(0,0,0,0.08)] border border-slate-200 hover:border-indigo-300'}`}
                        >
                            <input {...getInputProps()} />
                            <div className={`w-full h-full rounded-[2.5rem] border border-dashed flex flex-col items-center justify-center transition-all duration-700 relative overflow-hidden
                                ${isDragActive ? 'border-white/40 bg-indigo-600' : 'border-slate-100 bg-slate-50/50 group-hover:bg-white'}`}
                            >
                                {screenshots.length > 0 ? (
                                    <div className="absolute inset-0 p-8 overflow-y-auto no-scrollbar scroll-smooth" onClick={(e) => e.stopPropagation()}>
                                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
                                            {screenshots.map((file, idx) => (
                                                <div key={idx} className="aspect-[4/3] rounded-[2rem] overflow-hidden relative group/thumb shadow-2xl border-2 border-slate-100 bg-slate-950 animate-in zoom-in-95 duration-500">
                                                    <img
                                                        src={URL.createObjectURL(file)}
                                                        alt={`Screenshot ${idx + 1}`}
                                                        className="w-full h-full object-cover opacity-90 group-hover/thumb:opacity-100 transition-opacity duration-700"
                                                    />
                                                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity duration-500" />
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setScreenshots(prev => prev.filter((_, i) => i !== idx));
                                                        }}
                                                        className="absolute top-4 right-4 w-10 h-10 bg-white/95 text-rose-500 rounded-2xl flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition-all duration-500 hover:bg-rose-500 hover:text-white active:scale-90 shadow-2xl backdrop-blur-md translate-y-2 group-hover/thumb:translate-y-0"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            ))}
                                            <div
                                                onClick={() => {
                                                    const input = document.getElementById('add-more-input');
                                                    input?.click();
                                                }}
                                                className="aspect-[4/3] rounded-[2rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-4 hover:border-indigo-400 hover:bg-indigo-50/50 transition-all cursor-pointer group/add bg-white/50"
                                            >
                                                <input
                                                    id="add-more-input"
                                                    type="file"
                                                    multiple
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        if (e.target.files) {
                                                            setScreenshots(prev => [...prev, ...Array.from(e.target.files || [])]);
                                                        }
                                                    }}
                                                />
                                                <div className="w-14 h-14 rounded-[1.25rem] bg-white shadow-xl flex items-center justify-center group-hover/add:bg-indigo-600 group-hover/add:scale-110 transition-all duration-500">
                                                    <Plus className="w-6 h-6 text-slate-300 group-hover/add:text-white" />
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover/add:text-indigo-600 transition-colors">Add More</p>
                                                    <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest mt-1">Multi-Select</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center space-y-8 px-10">
                                        <div className="relative mx-auto w-28 h-28 flex items-center justify-center">
                                            <div className="absolute inset-0 bg-indigo-50 rounded-[2.5rem] scale-90 group-hover:scale-100 transition-transform duration-700 ease-out" />
                                            <ImageIcon className={`w-12 h-12 relative transition-all duration-700 ${isDragActive ? 'text-white scale-110' : 'text-slate-300 group-hover:text-indigo-500'}`} />
                                        </div>
                                        <div className="space-y-3">
                                            <h2 className={`text-3xl font-black tracking-tighter ${isDragActive ? 'text-white' : 'text-slate-900'}`}>
                                                {isDragActive ? 'Capture Received' : 'Drop your screenshots here'}
                                            </h2>
                                            <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${isDragActive ? 'text-indigo-200' : 'text-slate-400'}`}>
                                                or click to browse — PNG, JPG, GIF up to 10MB
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Bento Notes */}
                        <div className="bg-white rounded-[3rem] p-4 shadow-sm border border-slate-200 group focus-within:border-indigo-400 transition-all duration-500">
                            <div className="bg-slate-50/50 rounded-[2rem] p-8 group-focus-within:bg-white transition-all duration-500">
                                <div className="flex items-center gap-3 mb-6 ml-4">
                                    <Sparkles className="w-4 h-4 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                                    <label className="text-[11px] font-black text-slate-800 uppercase tracking-[0.4em]">DESCRIPTION</label>
                                </div>
                                <textarea
                                    placeholder="Describe the bug you encountered..."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={4}
                                    className="w-full px-4 bg-transparent focus:outline-none text-slate-800 placeholder-slate-300 text-xl font-medium tracking-tight leading-relaxed resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Secondary Control (Right) */}
                    <aside className="lg:col-span-4 space-y-12 h-full">
                        {/* Elite Master Control */}
                        <div className="bg-white rounded-[4rem] p-10 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.12)] border border-slate-200/60 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                                <Command className="w-24 h-24 text-slate-900" />
                            </div>

                            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] mb-12 text-center px-6">Elite Control Hub</h3>

                            <button
                                onClick={handleAnalyze}
                                disabled={screenshots.length === 0 || isAnalyzing}
                                className={`w-full h-28 rounded-[2.5rem] flex items-center justify-center gap-4 transition-all duration-700 shadow-2xl overflow-hidden relative
                                    ${isAnalyzing ? 'bg-indigo-500 cursor-wait shadow-indigo-200' : 'bg-indigo-600 hover:bg-slate-900 hover:shadow-indigo-300 hover:-translate-y-1.5 active:scale-[0.97] disabled:grayscale disabled:opacity-20 disabled:cursor-not-allowed group/btn shadow-indigo-100'}`}
                            >
                                {isAnalyzing ? (
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="w-6 h-6 border-[3px] border-white/20 border-t-white rounded-full animate-spin" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white animate-pulse">Processing...</span>
                                    </div>
                                ) : (
                                    <>
                                        <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                                            <ImageIcon className="w-4 h-4 text-white" />
                                        </div>
                                        <span className="text-white font-black text-lg tracking-tight uppercase">Create Jira Ticket</span>
                                    </>
                                )}
                            </button>

                            <div className="mt-12 space-y-6">
                                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Model</p>
                                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                                    </div>
                                    <p className="text-sm font-black text-slate-800 tracking-tight">Llama 4 Scout 17B</p>
                                </div>
                                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Latency</p>
                                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                    </div>
                                    <p className="text-sm font-black text-slate-800 tracking-tight">Optimized Engine</p>
                                </div>
                            </div>
                        </div>

                        {/* Timeline / History */}
                        {history.length > 0 && (
                            <div className="bg-white rounded-[4rem] p-10 shadow-sm border border-slate-200/50">
                                <div className="flex items-center justify-between mb-10">
                                    <h3 className="flex items-center gap-4 text-[11px] font-black text-slate-400 uppercase tracking-[0.4em]">
                                        <History className="w-4 h-4 text-slate-300" />
                                        Timeline
                                    </h3>
                                    <button
                                        onClick={clearHistory}
                                        className="p-3 hover:bg-rose-50 rounded-xl transition-all text-slate-200 hover:text-rose-500 border border-transparent hover:border-rose-100"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="space-y-6">
                                    {history.map((report) => (
                                        <div key={report.id} className="relative group/item">
                                            <a
                                                href={report.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="block p-6 bg-slate-50/50 rounded-[2.25rem] border border-slate-100 hover:border-slate-900 transition-all duration-500 shadow-sm hover:shadow-xl group-hover/item:-translate-y-1"
                                            >
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="text-[10px] font-black text-white bg-slate-900 px-3 py-1.5 rounded-lg tracking-widest uppercase italic">{report.key}</span>
                                                    <div className="flex items-center gap-1.5 opacity-30">
                                                        <ExternalLink className="w-3 h-3" />
                                                    </div>
                                                </div>
                                                <p className="text-slate-800 font-extrabold text-sm tracking-tight line-clamp-2 leading-snug">{report.title}</p>
                                                <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mt-4 flex items-center gap-2">
                                                    <div className="w-1 h-1 rounded-full bg-slate-200" /> {report.timestamp}
                                                </p>
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </aside>
                </div>
            </div>

            {showSettings && <Settings onClose={() => setShowSettings(false)} />}
        </main>
    );
}
