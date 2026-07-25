"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type HealthResponse = {
  ok?: boolean;
  status?: string;
  message?: string;
  embedding_provider?: string;
  llm_provider?: string;
};

type IndexResponse = {
  job_id?: string;
  kb_id?: string;
  status?: string;
  message?: string;
};

type JobResponse = {
  job_id?: string;
  status?: string;
  progress?: number;
  processed?: number;
  total?: number;
  error?: string;
  kb_id?: string;
};

type ChatSource = {
  title?: string;
  url?: string;
  timestamp_seconds?: number;
  snippet?: string;
};

type ChatResponse = {
  answer?: string;
  kb_id?: string;
  sources?: ChatSource[];
  error?: string;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  "http://localhost:8000";

function statusPill(status?: string) {
  if (!status) return "bg-zinc-500/20 text-zinc-200";
  if (["completed", "done", "success", "ok"].includes(status.toLowerCase())) {
    return "bg-emerald-500/20 text-emerald-200";
  }
  if (["failed", "error"].includes(status.toLowerCase())) {
    return "bg-rose-500/20 text-rose-200";
  }
  return "bg-amber-500/20 text-amber-200";
}

export default function Home() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);

  const [kbId, setKbId] = useState("demo");
  const [sourceInput, setSourceInput] = useState("");
  const [maxResults, setMaxResults] = useState("10");
  const [indexing, setIndexing] = useState(false);
  const [indexResult, setIndexResult] = useState<IndexResponse | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);

  const [jobIdInput, setJobIdInput] = useState("");
  const [job, setJob] = useState<JobResponse | null>(null);
  const [jobLoading, setJobLoading] = useState(false);
  const [jobError, setJobError] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chat, setChat] = useState<ChatResponse | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const effectiveJobId = useMemo(
    () => indexResult?.job_id || jobIdInput.trim(),
    [indexResult?.job_id, jobIdInput],
  );

  async function fetchHealth() {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`);
      const data = (await response.json()) as HealthResponse;
      if (!response.ok) {
        throw new Error(data.message || "Health check failed");
      }
      setHealth(data);
    } catch (error) {
      setHealthError(error instanceof Error ? error.message : "Request failed");
    } finally {
      setHealthLoading(false);
    }
  }

  async function handleIndex(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIndexing(true);
    setIndexError(null);
    setIndexResult(null);

    const payload: Record<string, string | number> = { kb_id: kbId };
    const trimmedSource = sourceInput.trim();
    if (trimmedSource.startsWith("http")) {
      payload.url = trimmedSource;
    } else if (trimmedSource) {
      payload.query = trimmedSource;
    }

    if (maxResults.trim()) {
      payload.max_results = Number(maxResults);
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/index`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as IndexResponse;
      if (!response.ok) {
        throw new Error(data.message || "Index request failed");
      }
      setIndexResult(data);
      if (data.job_id) {
        setJobIdInput(data.job_id);
      }
    } catch (error) {
      setIndexError(error instanceof Error ? error.message : "Request failed");
    } finally {
      setIndexing(false);
    }
  }

  async function fetchJob(jobId: string) {
    setJobLoading(true);
    setJobError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/jobs/${jobId}`);
      const data = (await response.json()) as JobResponse;
      if (!response.ok) {
        throw new Error(data.error || "Job lookup failed");
      }
      setJob(data);
    } catch (error) {
      setJobError(error instanceof Error ? error.message : "Request failed");
    } finally {
      setJobLoading(false);
    }
  }

  async function handleChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChatLoading(true);
    setChatError(null);
    setChat(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kb_id: kbId, question }),
      });
      const data = (await response.json()) as ChatResponse;
      if (!response.ok) {
        throw new Error(data.error || "Chat request failed");
      }
      setChat(data);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : "Request failed");
    } finally {
      setChatLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchHealth();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!job || !effectiveJobId) return;
    const status = job.status?.toLowerCase();
    if (!status || ["completed", "failed", "error", "done", "success"].includes(status)) {
      return;
    }

    const interval = setInterval(() => {
      void fetchJob(effectiveJobId);
    }, 2500);

    return () => clearInterval(interval);
  }, [job, effectiveJobId]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#1e293b,_#020617_45%)] px-4 py-8 text-slate-100 sm:px-6 lg:px-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">YouTube Knowledge Engine</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Control Center</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-300 sm:text-base">
            Ingest videos or search results, monitor indexing jobs, and chat with your knowledge base from one place.
          </p>
          <p className="mt-4 text-xs text-slate-400">API: {API_BASE_URL}</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-medium">Backend Status</h2>
              <button
                type="button"
                onClick={fetchHealth}
                className="rounded-full bg-cyan-400/20 px-4 py-1.5 text-sm font-medium text-cyan-100 hover:bg-cyan-300/30"
              >
                {healthLoading ? "Checking..." : "Refresh"}
              </button>
            </div>
            {healthError ? (
              <p className="rounded-xl bg-rose-500/20 px-3 py-2 text-sm text-rose-100">{healthError}</p>
            ) : health ? (
              <dl className="grid gap-2 text-sm">
                <div className="flex justify-between rounded-xl bg-black/20 px-3 py-2">
                  <dt>Status</dt>
                  <dd>{health.status || (health.ok ? "ok" : "unknown")}</dd>
                </div>
                <div className="flex justify-between rounded-xl bg-black/20 px-3 py-2">
                  <dt>Embedding</dt>
                  <dd>{health.embedding_provider || "n/a"}</dd>
                </div>
                <div className="flex justify-between rounded-xl bg-black/20 px-3 py-2">
                  <dt>Answerer</dt>
                  <dd>{health.llm_provider || "n/a"}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-slate-300">No health data yet.</p>
            )}
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <h2 className="mb-4 text-xl font-medium">Index Content</h2>
            <form className="space-y-3" onSubmit={handleIndex}>
              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">Knowledge base ID</span>
                <input
                  value={kbId}
                  onChange={(event) => setKbId(event.target.value)}
                  required
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 outline-none ring-cyan-300 focus:ring"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">Video/playlist/channel URL or search query</span>
                <input
                  value={sourceInput}
                  onChange={(event) => setSourceInput(event.target.value)}
                  placeholder="https://youtu.be/... or topic query"
                  required
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 outline-none ring-cyan-300 focus:ring"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">Max results</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={maxResults}
                  onChange={(event) => setMaxResults(event.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 outline-none ring-cyan-300 focus:ring"
                />
              </label>
              <button
                type="submit"
                disabled={indexing}
                className="w-full rounded-xl bg-cyan-400 px-4 py-2 font-semibold text-slate-900 transition hover:bg-cyan-300 disabled:opacity-60"
              >
                {indexing ? "Starting..." : "Start Indexing"}
              </button>
            </form>
            {indexError ? <p className="mt-3 text-sm text-rose-200">{indexError}</p> : null}
            {indexResult?.job_id ? (
              <p className="mt-3 text-sm text-emerald-200">Job started: {indexResult.job_id}</p>
            ) : null}
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <h2 className="mb-4 text-xl font-medium">Job Progress</h2>
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (effectiveJobId) {
                  void fetchJob(effectiveJobId);
                }
              }}
            >
              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">Job ID</span>
                <input
                  value={jobIdInput}
                  onChange={(event) => setJobIdInput(event.target.value)}
                  placeholder="Paste a job id"
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 outline-none ring-cyan-300 focus:ring"
                />
              </label>
              <button
                type="submit"
                disabled={jobLoading || !effectiveJobId}
                className="w-full rounded-xl bg-indigo-400 px-4 py-2 font-semibold text-slate-900 transition hover:bg-indigo-300 disabled:opacity-60"
              >
                {jobLoading ? "Loading..." : "Check Job"}
              </button>
            </form>
            {jobError ? <p className="mt-3 text-sm text-rose-200">{jobError}</p> : null}
            {job ? (
              <div className="mt-4 space-y-2 text-sm">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusPill(job.status)}`}>
                  {job.status || "pending"}
                </span>
                <p>Processed: {job.processed ?? 0}</p>
                <p>Total: {job.total ?? "unknown"}</p>
                <p>Progress: {job.progress ?? 0}%</p>
                {job.error ? <p className="text-rose-200">{job.error}</p> : null}
              </div>
            ) : null}
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <h2 className="mb-4 text-xl font-medium">Ask Your Knowledge Base</h2>
            <form className="space-y-3" onSubmit={handleChat}>
              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">Question</span>
                <textarea
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  rows={4}
                  required
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 outline-none ring-cyan-300 focus:ring"
                  placeholder="What are the key takeaways?"
                />
              </label>
              <button
                type="submit"
                disabled={chatLoading}
                className="w-full rounded-xl bg-emerald-400 px-4 py-2 font-semibold text-slate-900 transition hover:bg-emerald-300 disabled:opacity-60"
              >
                {chatLoading ? "Asking..." : "Get Answer"}
              </button>
            </form>
            {chatError ? <p className="mt-3 text-sm text-rose-200">{chatError}</p> : null}
            {chat?.answer ? (
              <div className="mt-4 space-y-3 text-sm">
                <p className="rounded-xl bg-black/25 p-3 leading-6 text-slate-100">{chat.answer}</p>
                {chat.sources?.length ? (
                  <ul className="space-y-2">
                    {chat.sources.map((source, index) => (
                      <li key={`${source.url || "source"}-${index}`} className="rounded-xl bg-black/20 p-3">
                        <p className="font-medium">{source.title || `Source ${index + 1}`}</p>
                        {source.snippet ? <p className="mt-1 text-slate-300">{source.snippet}</p> : null}
                        {source.url ? (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block text-cyan-200 underline"
                          >
                            Open source
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
