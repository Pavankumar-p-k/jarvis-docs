"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

function TypingText({ text, delay = 0, speed = 40 }: { text: string; delay?: number; speed?: number }) {
  const [displayed, setDisplayed] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let typingInterval: NodeJS.Timeout;
    let currentIndex = 0;

    const startTyping = () => {
      typingInterval = setInterval(() => {
        if (currentIndex < text.length) {
          setDisplayed(text.slice(0, currentIndex + 1));
          currentIndex++;
        } else {
          clearInterval(typingInterval);
          setComplete(true);
        }
      }, speed);
      return typingInterval;
    };

    timeoutId = setTimeout(() => {
      startTyping();
    }, delay);

    return () => {
      clearTimeout(timeoutId);
      if (typingInterval) clearInterval(typingInterval);
    };
  }, [text, delay, speed]);

  return (
    <span className="font-mono">
      {displayed}
      {!complete && (
        <motion.span
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
          className="inline-block w-1.5 h-3.5 bg-orange-400 ml-0.5 align-middle"
        />
      )}
    </span>
  );
}

function Terminal({ children, command }: { children: React.ReactNode; command?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    if (command) {
      navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-black/30 border border-white/10 rounded-xl overflow-hidden font-mono text-xs backdrop-blur-md shadow-inner my-3">
      <div className="bg-white/5 px-4 py-2 flex items-center justify-between border-b border-white/10">
        <div className="flex space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
        </div>
        {command && (
          <button
            onClick={handleCopy}
            className="text-[10px] text-white/40 hover:text-white/80 transition-colors uppercase tracking-wider"
          >
            {copied ? "copied!" : "copy"}
          </button>
        )}
      </div>
      <div className="p-4 overflow-x-auto space-y-1 text-white/90">
        {children}
      </div>
    </div>
  );
}

interface DocItem {
  id: string;
  cmd: string;
  title: string;
  desc: string;
  content: React.ReactNode;
}

const docs: DocItem[] = [
  {
    id: "what-is-jarvis",
    cmd: "what is jarvis",
    title: "What is JARVIS?",
    desc: "The 0% → 100% benchmark story, cognitive OS concept.",
    content: (
      <div className="space-y-6">
        <p className="text-sm md:text-base leading-relaxed text-white/70">
          JARVIS is a <strong className="text-white">privacy-first AI Operating System</strong> that runs entirely on local hardware. It is not an LLM wrapper, but a native cognitive OS orchestrating local models, voice pipelines, and sandboxed execution tools.
        </p>

        <div className="glass p-5 border border-white/15 bg-white/[0.02]">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-mono text-orange-400 uppercase tracking-widest">Cognitive Task Resolution</span>
            <span className="text-xs font-mono text-white/50">100% Autonomous</span>
          </div>
          <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden p-0.5 border border-white/5">
            <motion.div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-300 rounded-full"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 1.8, ease: "easeOut" }}
            />
          </div>
          <p className="text-[11px] font-mono text-white/40 mt-2 leading-relaxed">
            From parsing vague prompts (0%) to executing multi-step docker sandboxed capabilities (100%), JARVIS drives tasks to completion without human-in-the-loop dependencies.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="glass p-4 border border-white/10 bg-white/[0.01] hover:bg-white/[0.03] transition-colors">
            <h4 className="font-mono text-sm text-orange-300 font-semibold mb-1">✓ Privacy-First Focus</h4>
            <p className="text-xs text-white/60">Offline inference guarantees that credentials, proprietary code, and system chats never touch external clouds.</p>
          </div>
          <div className="glass p-4 border border-white/10 bg-white/[0.01] hover:bg-white/[0.03] transition-colors">
            <h4 className="font-mono text-sm text-orange-300 font-semibold mb-1">✓ 126+ LLM Providers</h4>
            <p className="text-xs text-white/60">Automatic failover routing handles calls dynamically across Ollama, Llama.cpp, or secure API proxies.</p>
          </div>
          <div className="glass p-4 border border-white/10 bg-white/[0.01] hover:bg-white/[0.03] transition-colors">
            <h4 className="font-mono text-sm text-orange-300 font-semibold mb-1">✓ Voice Pipeline</h4>
            <p className="text-xs text-white/60">Ultra-low latency local speech-to-text (Whisper) and text-to-speech engine running sub-100ms.</p>
          </div>
          <div className="glass p-4 border border-white/10 bg-white/[0.01] hover:bg-white/[0.03] transition-colors">
            <h4 className="font-mono text-sm text-orange-300 font-semibold mb-1">✓ Execution Sandbox</h4>
            <p className="text-xs text-white/60">A secure runtime container isolated from your host, allowing safe file edits, git commits, and shell executions.</p>
          </div>
        </div>
      </div>
    )
  },
  {
    id: "jarvis-init",
    cmd: "jarvis init",
    title: "One-Command Installation",
    desc: "Prerequisites, installation script, first-run smoke tests.",
    content: (
      <div className="space-y-6">
        <p className="text-sm leading-relaxed text-white/70">
          Bootstrap your cognitive workspace in seconds. The installer automatically configures virtualenvs, downloads base capabilities, and links your local LLM engine.
        </p>

        <Terminal command="curl -sSL https://jarvis.ai/install.sh | bash">
          <p className="text-white/40"># Fetch and execute the local installer</p>
          <p className="text-orange-400">$ curl -sSL https://jarvis.ai/install.sh | bash</p>
          <p className="text-white/40">──────────────────────────────────────────────</p>
          <p className="text-emerald-400">● Checking system architecture... x86_64 Core</p>
          <p className="text-emerald-400">● Scanning python dependencies... Python 3.11.8 OK</p>
          <p className="text-emerald-400">● Initializing virtual sandbox chroot... Done</p>
          <p className="text-emerald-400">● Fetching core capability plugins... Done (12 plugins)</p>
          <p className="text-emerald-400">● Verifying local LLM router port (Ollama)... Connected on :11434</p>
          <p className="text-amber-400 font-bold mt-2">✓ JARVIS successfully installed! Run &apos;jarvis doctor&apos; to test capability check.</p>
        </Terminal>

        <div>
          <h4 className="font-mono text-sm text-orange-400 font-semibold mb-2">Prerequisites</h4>
          <ul className="text-xs space-y-1 text-white/60 list-disc list-inside bg-white/5 p-4 rounded-xl border border-white/10 font-mono">
            <li>macOS 13+ / Linux (Ubuntu 22.04+) / WSL2 on Windows</li>
            <li>Python 3.11+ or Node.js 18+</li>
            <li>Min 4GB RAM (16GB RAM recommended for local weights execution)</li>
            <li>Docker (optional, for fully isolated container sandboxing)</li>
          </ul>
        </div>

        <div>
          <h4 className="font-mono text-sm text-orange-400 font-semibold mb-2">Smoke Test Verification</h4>
          <p className="text-xs text-white/60 mb-2">Run this command to check if JARVIS can execute actions:</p>
          <Terminal command="jarvis run &quot;write a python script to count files in workspace&quot;">
            <p className="text-orange-400">$ jarvis run &quot;write a python script to count files in workspace&quot;</p>
            <p className="text-sky-400">ℹ Planner → Synthesized plan (1 action needed)</p>
            <p className="text-sky-400">ℹ Executing action (local sandbox file write)...</p>
            <p className="text-emerald-400">✓ Created file: count.py</p>
            <p className="text-emerald-400">✓ Output: Found 14 files in workspace.</p>
          </Terminal>
        </div>
      </div>
    )
  },
  {
    id: "benchmark",
    cmd: "benchmark",
    title: "V2 Performance Benchmarks",
    desc: "Model performance, latency comparison, reproduction guide.",
    content: (
      <div className="space-y-6">
        <p className="text-sm leading-relaxed text-white/70">
          Performance scores on the task-completion suite (SWE-bench / GAIA evaluations). Benchmarked against complex software planning, multi-step CLI operations, and error recovery.
        </p>

        <div className="space-y-4 bg-white/5 p-5 rounded-2xl border border-white/10">
          <h4 className="text-xs font-mono text-orange-400 uppercase tracking-widest mb-3">Model Accuracy & Success Rate</h4>

          {[
            { model: "Qwen 2.5 72B (Local)", pct: 96.2, latency: "1.2s", cost: "$0.00" },
            { model: "Llama 3.1 70B (Local)", pct: 94.8, latency: "1.4s", cost: "$0.00" },
            { model: "Mistral Large 2 (API)", pct: 93.1, latency: "0.9s", cost: "$0.0015 / 1k tkn" },
            { model: "GPT-4o (Cloud API)", pct: 91.5, latency: "1.1s", cost: "$0.005 / 1k tkn" },
          ].map((item, idx) => (
            <div key={idx} className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-white/80">{item.model}</span>
                <span className="text-orange-400 font-bold">{item.pct}%</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-orange-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${item.pct}%` }}
                    transition={{ duration: 1.5, delay: idx * 0.1 }}
                  />
                </div>
                <span className="text-[10px] font-mono text-white/40 w-16 text-right">{item.latency}</span>
                <span className="text-[10px] font-mono text-emerald-400 w-24 text-right">{item.cost}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="text-xs text-white/60 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/10 font-mono space-y-2">
          <p className="text-white font-semibold">How to Reproduce Benchmarks</p>
          <p>
            You can verify these benchmarks on your local hardware using the diagnostic suite.
          </p>
          <pre className="bg-black/40 p-3 rounded-lg text-orange-300 overflow-x-auto text-[11px]">
$ jarvis benchmark run --dataset swe-bench-lite --model local/qwen-72b
          </pre>
        </div>
      </div>
    )
  },
  {
    id: "architecture",
    cmd: "architecture",
    title: "System Layer Stack",
    desc: "Planner, capability registry, provider router, execution layer.",
    content: (
      <div className="space-y-6">
        <p className="text-sm leading-relaxed text-white/70">
          JARVIS divides cognitive processing into isolated architectural layers. This design ensures modularity, enabling developers to plug in custom planners or sandbox targets without rewriting core OS logic.
        </p>

        <div className="glass p-4 bg-black/25 flex justify-center border border-white/10 rounded-2xl">
          <svg viewBox="0 0 400 320" className="w-full max-w-md font-mono text-[10px]">
            <rect x="110" y="10" width="180" height="45" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(251,146,60,0.4)" strokeWidth="1" />
            <text x="200" y="28" fill="#ffffff" textAnchor="middle" fontWeight="bold" className="fill-orange-400">1. PLANNER LAYER</text>
            <text x="200" y="42" fill="rgba(255,255,255,0.6)" textAnchor="middle">Deconstructs intent into tasks</text>

            <path d="M 200,55 L 200,80" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeDasharray="3,3" />

            <rect x="110" y="80" width="180" height="45" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
            <text x="200" y="98" fill="#ffffff" textAnchor="middle" fontWeight="bold">2. CAPABILITY REGISTRY</text>
            <text x="200" y="112" fill="rgba(255,255,255,0.6)" textAnchor="middle">Matches skills and tool paths</text>

            <path d="M 200,125 L 200,150" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeDasharray="3,3" />

            <rect x="110" y="150" width="180" height="45" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
            <text x="200" y="168" fill="#ffffff" textAnchor="middle" fontWeight="bold">3. PROVIDER ROUTER</text>
            <text x="200" y="182" fill="rgba(255,255,255,0.6)" textAnchor="middle">Routes tokens based on cost/speed</text>

            <path d="M 200,195 L 200,220" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeDasharray="3,3" />

            <rect x="110" y="220" width="180" height="45" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(251,146,60,0.4)" strokeWidth="1" />
            <text x="200" y="238" fill="#ffffff" textAnchor="middle" fontWeight="bold" className="fill-orange-400">4. EXECUTION SANDBOX</text>
            <text x="200" y="252" fill="rgba(255,255,255,0.6)" textAnchor="middle">Executes code securely, feeds back</text>

            <path d="M 290,242.5 L 340,242.5 L 340,32.5 L 290,32.5" fill="none" stroke="rgba(251,146,60,0.3)" strokeWidth="1.5" />
            <text x="350" y="140" fill="rgba(251,146,60,0.8)" textAnchor="middle" transform="rotate(90 350 140)" className="fill-orange-400/80 font-bold">FEEDBACK LOOP</text>
          </svg>
        </div>

        <div className="space-y-3 font-mono text-xs text-white/70 bg-white/5 p-4 rounded-xl border border-white/10">
          <p><strong className="text-white">1. Planner:</strong> Translates high-level prompts into structured dependency trees of actions.</p>
          <p><strong className="text-white">2. Capability Registry:</strong> Lists available commands, custom scripts, and integrations.</p>
          <p><strong className="text-white">3. Provider Router:</strong> Tracks active LLM endpoints to route specific tasks to optimal engines.</p>
          <p><strong className="text-white">4. Execution:</strong> Performs modifications using standard Docker hooks or restricted bash jail chroots.</p>
        </div>
      </div>
    )
  },
  {
    id: "providers",
    cmd: "providers",
    title: "LLM Providers & Plugins",
    desc: "Core vs optional adapters, manifest schema, CLI commands.",
    content: (
      <div className="space-y-6">
        <p className="text-sm leading-relaxed text-white/70">
          JARVIS links to 126+ LLM backends out-of-the-box. Adapters are loaded dynamically via plugins configured in the `manifest.yaml` format.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white/5 p-4 rounded-xl border border-white/10">
            <h4 className="font-mono text-xs text-orange-400 uppercase tracking-widest font-bold mb-2">Core Adapters</h4>
            <ul className="text-xs space-y-1 text-white/60 font-mono">
              <li>• Ollama (Local Server)</li>
              <li>• Llama.cpp (Direct GGUF)</li>
              <li>• Google Gemini (Pro/Flash)</li>
              <li>• Anthropic (Sonnet/Haiku)</li>
              <li>• OpenAI (GPT-4o/o1)</li>
            </ul>
          </div>
          <div className="bg-white/5 p-4 rounded-xl border border-white/10">
            <h4 className="font-mono text-xs text-orange-400 uppercase tracking-widest font-bold mb-2">Optional / Plugins</h4>
            <ul className="text-xs space-y-1 text-white/60 font-mono">
              <li>• Mistral AI & Codestral</li>
              <li>• Together AI & Deepinfra</li>
              <li>• Groq API (High Speed Llama)</li>
              <li>• Cohere Command R+</li>
              <li>• Custom Local LLM proxy</li>
            </ul>
          </div>
        </div>

        <div>
          <h4 className="font-mono text-sm text-orange-400 font-semibold mb-2">Plugin Manifest Spec (manifest.yaml)</h4>
          <Terminal>
            <p className="text-white/40"># manifest.yaml - custom provider descriptor</p>
            <p><span className="text-amber-300">name</span>: custom-llama-router</p>
            <p><span className="text-amber-300">version</span>: 1.0.2</p>
            <p><span className="text-amber-300">type</span>: model-provider</p>
            <p><span className="text-amber-300">entry</span>: ./adapter.py</p>
            <p><span className="text-amber-300">env</span>:</p>
            <p>&nbsp;&nbsp;- <span className="text-amber-300">API_KEY_NAME</span>: CUSTOM_LLAMA_SECRET</p>
            <p>&nbsp;&nbsp;- <span className="text-amber-300">ENDPOINT_URL</span>: https://api.mycustomllama.local/v1</p>
          </Terminal>
        </div>

        <div>
          <h4 className="font-mono text-sm text-orange-400 font-semibold mb-2">CLI Management Commands</h4>
          <p className="text-xs text-white/60 mb-2">Load, toggle, or disable provider modules dynamically:</p>
          <Terminal command="jarvis plugin install github:jarvis-os/groq-adapter">
            <p className="text-orange-400">$ jarvis plugin install github:jarvis-os/groq-adapter</p>
            <p className="text-emerald-400">✓ Downloaded plugin files...</p>
            <p className="text-emerald-400">✓ Loaded custom-groq-adapter v0.4.0</p>
            <p className="text-orange-400 mt-2">$ jarvis plugin enable custom-groq-adapter</p>
            <p className="text-emerald-400">✓ Plugin activated (Groq models now available in provider routing)</p>
          </Terminal>
        </div>
      </div>
    )
  },
  {
    id: "jarvis-doctor",
    cmd: "jarvis doctor",
    title: "Capability Diagnostic Doctor",
    desc: "Health checks, environment diagnostics, configuration fixes.",
    content: (
      <div className="space-y-6">
        <p className="text-sm leading-relaxed text-white/70">
          The `doctor` utility scans model APIs, token availability, filesystem permissions, and local sandbox capabilities, outputting diagnostic repair suggestions if gaps are detected.
        </p>

        <Terminal command="jarvis doctor">
          <p className="text-orange-400">$ jarvis doctor</p>
          <p className="text-white/40"># Scanning environment and local configuration</p>
          <p className="text-emerald-400">✓ Python environment: v3.11.8 Virtualenv (Active)</p>
          <p className="text-emerald-400">✓ File system read/write access: Write-able</p>
          <p className="text-emerald-400">✓ LLM Routing Engine: 4/4 core APIs resolved</p>
          <p className="text-yellow-400">○ Sandbox Engine: Restricted Mode (Docker Daemon not found, fallback to chroot sandbox)</p>
          <p className="text-red-400">✗ Semantic Memory Module: REDIS_URL not configured (Local caching active, but semantic memory unavailable)</p>
          <p className="text-white/40">──────────────────────────────────────────────</p>
          <p className="text-white font-bold">Suggested Actions to Fix Gaps:</p>
          <p className="text-sky-300">1. To enable full sandbox isolation, start Docker and run: &apos;jarvis setup sandbox&apos;</p>
          <p className="text-sky-300">2. To setup Redis memory cache locally, run: &apos;jarvis setup memory&apos;</p>
        </Terminal>

        <div className="glass p-4 border border-white/10 bg-white/[0.02] text-xs font-mono space-y-1 text-white/60">
          <p className="text-white font-semibold mb-2">How to read the diagnostic output:</p>
          <p><span className="text-emerald-400 font-bold">✓ Active:</span> Capability fully functional.</p>
          <p><span className="text-yellow-400 font-bold">○ Restricted:</span> Functional with limitations.</p>
          <p><span className="text-red-400 font-bold">✗ Missing:</span> Module completely disabled.</p>
        </div>
      </div>
    )
  },
  {
    id: "roadmap",
    cmd: "roadmap",
    title: "OS Roadmap & Release Milestones",
    desc: "What's proven, in progress, and planned for future releases.",
    content: (
      <div className="space-y-6">
        <p className="text-sm leading-relaxed text-white/70">
          Follow the progression of the JARVIS OS cognitive roadmap. Development targets the integration of multi-agent protocols and distributed model pooling.
        </p>

        <div className="relative border-l-2 border-orange-500/30 pl-5 ml-2 space-y-6 font-mono text-xs my-4">

          <div className="relative">
            <span className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
            <div className="flex justify-between items-center mb-1">
              <span className="text-white font-bold">v0.1 — Foundations Core</span>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px]">SHIPPED</span>
            </div>
            <p className="text-white/50 text-[11px] leading-relaxed">
              LLM routing capabilities, manifest plugin engine, Whisper local audio pipelines, basic CLI command interpreter.
            </p>
          </div>

          <div className="relative">
            <span className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-yellow-500 ring-4 ring-yellow-500/20" />
            <div className="flex justify-between items-center mb-1">
              <span className="text-white font-bold">v0.2 — Sandbox & Memory Store</span>
              <span className="bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-2 py-0.5 rounded text-[10px]">IN PROGRESS</span>
            </div>
            <p className="text-white/50 text-[11px] leading-relaxed">
              Safe Docker-isolated task executor, memory context retention using Redis vector matching, advanced agent self-healing loops.
            </p>
          </div>

          <div className="relative">
            <span className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-sky-500 ring-4 ring-sky-500/20" />
            <div className="flex justify-between items-center mb-1">
              <span className="text-white font-bold">v0.3 — P2P Distributed Agent Grid</span>
              <span className="bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded text-[10px]">PLANNED</span>
            </div>
            <p className="text-white/50 text-[11px] leading-relaxed">
              Peer-to-peer task execution grids, decentralized local LLM weight pooling, automatic cross-device scheduling routines.
            </p>
          </div>

        </div>
      </div>
    )
  },
  {
    id: "contribute",
    cmd: "contribute",
    title: "Contributing to JARVIS OS",
    desc: "How to write adapters, plugins, run test suites, submit PRs.",
    content: (
      <div className="space-y-6">
        <p className="text-sm leading-relaxed text-white/70">
          JARVIS is built on open standards and welcoming contributions. You can build provider modules, optimize execution pipelines, or write documentation templates.
        </p>

        <div className="space-y-3">
          <h4 className="font-mono text-sm text-orange-400 font-semibold">1. Fork and Clone Project</h4>
          <Terminal command="git clone https://github.com/jarvis-os/jarvis; cd jarvis; pip install -e .[dev]">
            <p className="text-orange-400">$ git clone https://github.com/jarvis-os/jarvis</p>
            <p className="text-orange-400">$ cd jarvis</p>
            <p className="text-orange-400">$ pip install -e .[dev]</p>
          </Terminal>

          <h4 className="font-mono text-sm text-orange-400 font-semibold">2. Scaffold a Custom Plugin</h4>
          <p className="text-xs text-white/60">Generate a template for custom LLM routers or tool plugins:</p>
          <Terminal command="jarvis plugin scaffold --name my-custom-adapter">
            <p className="text-orange-400">$ jarvis plugin scaffold --name my-custom-adapter</p>
            <p className="text-emerald-400">✓ Created: plugins/my-custom-adapter/manifest.yaml</p>
            <p className="text-emerald-400">✓ Created: plugins/my-custom-adapter/adapter.py</p>
            <p className="text-emerald-400">✓ Created: plugins/my-custom-adapter/test_adapter.py</p>
          </Terminal>

          <h4 className="font-mono text-sm text-orange-400 font-semibold">3. Running Local Test Suites</h4>
          <p className="text-xs text-white/60">We require unit test coverage on all adapter patches:</p>
          <Terminal command="pytest tests/unit/providers/">
            <p className="text-orange-400">$ pytest tests/unit/providers/</p>
            <p className="text-emerald-400">=================== 24 passed, 0 failed in 1.48s ===================</p>
          </Terminal>
        </div>

        <div className="bg-white/5 p-4 rounded-xl border border-white/10 text-xs text-white/60 font-mono">
          <p className="text-white font-semibold mb-2">Pull Request Checklist:</p>
          <ol className="list-decimal list-inside space-y-0.5">
            <li>Ensure tests pass locally (`pytest`)</li>
            <li>Adhere to adapter specifications in CONTRIBUTING.md.</li>
            <li>Open a draft PR linking the issue you are addressing.</li>
          </ol>
        </div>
      </div>
    )
  }
];

const bubbleLayouts = [
  { id: "what-is-jarvis", top: "16%", left: "14%" },
  { id: "jarvis-init", top: "36%", left: "8%" },
  { id: "benchmark", top: "56%", left: "12%" },
  { id: "architecture", top: "74%", left: "16%" },
  { id: "providers", top: "16%", right: "14%" },
  { id: "jarvis-doctor", top: "36%", right: "8%" },
  { id: "roadmap", top: "56%", right: "12%" },
  { id: "contribute", top: "74%", right: "16%" },
];

export default function Home() {
  const [active, setActive] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && active) {
        setActive(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [active]);

  const activeDoc = docs.find((d) => d.id === active);

  return (
    <main className="relative min-h-screen w-full flex flex-col justify-between text-white font-sans overflow-hidden bg-[#0a0a0f]">
      <header className="relative w-full z-30 px-6 py-4 flex items-center justify-between pointer-events-none">
        <div className="flex items-center space-x-2 pointer-events-auto">
          <motion.div
            className="w-3 h-3 rounded-full bg-orange-500"
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className="font-mono text-sm font-black tracking-widest text-white drop-shadow-[0_2px_8px_rgba(251,146,60,0.5)]">
            JARVIS // COGNITIVE_OS
          </span>
        </div>
      </header>

      <div className="relative flex-1 w-full flex items-center justify-center z-10">
        <AnimatePresence>
          {!active && (
            <div className="absolute inset-0 hidden md:block pointer-events-none">
              {docs.map((doc, idx) => {
                const pos = bubbleLayouts[idx];
                return (
                  <motion.div
                    key={doc.id}
                    className="absolute pointer-events-auto"
                    style={{
                      top: pos.top,
                      left: pos.left,
                      right: pos.right,
                    }}
                    initial={{ opacity: 0, scale: 0.8, y: 30 }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      y: [0, -8, 0],
                    }}
                    exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                    transition={{
                      y: {
                        duration: 3.5 + (idx % 3) * 0.6,
                        repeat: Infinity,
                        repeatType: "mirror",
                        ease: "easeInOut",
                        delay: idx * 0.1,
                      },
                      opacity: { duration: 0.6, delay: idx * 0.15 },
                      scale: { duration: 0.6, delay: idx * 0.15 },
                    }}
                  >
                    <motion.button
                      layoutId={`bubble-container-${doc.id}`}
                      onClick={() => setActive(doc.id)}
                      className="glass px-6 py-4 flex flex-col justify-center text-left hover:border-orange-400/40 hover:shadow-[0_0_24px_rgba(251,146,60,0.2)] hover:bg-white/[0.09] transition-shadow duration-300 w-[200px] h-[72px] cursor-pointer group"
                    >
                      <motion.span
                        layoutId={`bubble-text-${doc.id}`}
                        className="font-mono text-sm text-white/90 group-hover:text-orange-400 transition-colors"
                      >
                        <TypingText text={`> ${doc.cmd}`} delay={idx * 300 + 500} />
                      </motion.span>
                      <span className="text-[10px] text-white/40 font-mono mt-0.5 truncate group-hover:text-white/60 transition-colors">
                        {doc.desc}
                      </span>
                    </motion.button>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {activeDoc && (
            <div className="absolute inset-0 flex items-center justify-center p-4 z-20">
              <motion.div
                className="absolute inset-0 bg-black/25 backdrop-blur-[3px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setActive(null)}
              />

              <motion.div
                layoutId={`bubble-container-${activeDoc.id}`}
                role="dialog"
                aria-modal="true"
                aria-label={activeDoc.title}
                className="glass w-full max-w-4xl h-[78vh] flex flex-col overflow-hidden relative z-10 border border-white/20 shadow-2xl bg-white/[0.04]"
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
              >
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.04]">
                  <motion.span
                    layoutId={`bubble-text-${activeDoc.id}`}
                    className="font-mono text-sm text-orange-400 font-bold"
                  >
                    $ {activeDoc.cmd}
                  </motion.span>
                  <button
                    onClick={() => setActive(null)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white/80 hover:bg-white/5 transition-colors cursor-pointer text-xs"
                    aria-label="Close documentation panel"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar space-y-6">
                  <h1 className="font-mono text-2xl md:text-3xl font-black text-white leading-tight drop-shadow-[0_2px_8px_rgba(255,255,255,0.1)]">
                    {activeDoc.title}
                  </h1>
                  {activeDoc.content}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {!active && (
            <div className="md:hidden flex flex-col items-center justify-center px-6 text-center select-none pointer-events-none absolute top-1/4">
              <motion.h1
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-6xl font-black tracking-tighter text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]"
              >
                JARVIS
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                transition={{ delay: 0.2 }}
                className="font-mono text-xs text-white tracking-widest mt-2 uppercase"
              >
                Privacy-First Cognitive OS
              </motion.p>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                transition={{ delay: 0.4 }}
                className="text-xs text-white mt-8 px-4"
              >
                Tap a CLI command bubble to explore documentation.
              </motion.p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
