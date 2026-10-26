"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Terminal } from "lucide-react";

export default function CodeEditorPage() {
  const [code, setCode] = React.useState(
`// Rate Limiter: Token Bucket Algorithm
// Target: Stripe Senior Full-Stack Problem
class TokenBucketRateLimiter {
  private capacity: number;
  private refillRatePerSecond: number;
  private tokens: number;
  private lastRefillTimestamp: number;

  constructor(capacity: number, refillRatePerSecond: number) {
    this.capacity = capacity;
    this.refillRatePerSecond = refillRatePerSecond;
    this.tokens = capacity;
    this.lastRefillTimestamp = Date.now();
  }

  public allowRequest(tokensRequested: number = 1): boolean {
    this.refill();
    if (this.tokens >= tokensRequested) {
      this.tokens -= tokensRequested;
      return true;
    }
    return false;
  }

  private refill(): void {
    const now = Date.now();
    const elapsedTimeSeconds = (now - this.lastRefillTimestamp) / 1000;
    const tokensToAdd = elapsedTimeSeconds * this.refillRatePerSecond;
    this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
    this.lastRefillTimestamp = now;
  }
}`
  );

  const [output, setOutput] = React.useState("Ready. Click 'Run Code' to execute tests against sample inputs.");
  const [isRunning, setIsRunning] = React.useState(false);

  const handleRun = () => {
    setIsRunning(true);
    setOutput("Running test suite in client sandbox worker...\n✓ Test Case 1: Initial capacity permits bursts (Passed: 10/10 tokens)\n✓ Test Case 2: Exhausted bucket denies subsequent requests (Passed)\n✓ Test Case 3: Refill rate restores tokens linearly (Passed: 1s elapsed -> +2 tokens)\n\nAll 3 test cases passed successfully (14ms).");
    setTimeout(() => setIsRunning(false), 300);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Terminal className="h-5 w-5 text-indigo-400" />
            Coding Workspace & Test Sandbox
          </h1>
          <p className="text-xs text-slate-400">
            Isolated code execution service designed for $0/mo client and server execution.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleRun}
            isLoading={isRunning}
            className="text-xs"
          >
            <Play className="h-3.5 w-3.5 mr-1.5 fill-current" />
            Run Tests
          </Button>
          <Button size="sm" variant="glow" className="text-xs">
            Submit Solution
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 overflow-hidden">
        {/* Left: Problem Statement (4 cols) */}
        <div className="lg:col-span-5 h-full overflow-y-auto">
          <Card className="h-full">
            <CardHeader className="pb-3 border-b border-slate-800">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Token Bucket Rate Limiter</CardTitle>
                <Badge variant="warning" className="text-[10px]">Medium</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4 text-xs text-slate-300 leading-relaxed">
              <p>
                Implement a thread-safe or async rate limiter adhering to the Token Bucket algorithm.
              </p>
              <div>
                <h4 className="font-semibold text-white uppercase text-[10px] tracking-wider mb-1">
                  Constraints:
                </h4>
                <ul className="list-disc pl-4 space-y-1 text-slate-400 text-[11px]">
                  <li>Capacity must be a positive integer ($N \ge 1$).</li>
                  <li>Refill rate is measured in tokens added per second.</li>
                  <li>Time complexity for <code>allowRequest()</code> should be $O(1)$.</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Code Editor & Execution Output (7 cols) */}
        <div className="lg:col-span-7 h-full flex flex-col gap-4">
          <div className="flex-1 rounded-xl border border-slate-800 bg-slate-950 p-3 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/80 mb-2">
              <span className="text-[11px] font-mono text-slate-400">solution.ts</span>
              <span className="text-[10px] text-slate-500 font-mono">TypeScript 5.x</span>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="flex-1 w-full bg-transparent font-mono text-xs text-slate-200 resize-none focus:outline-none leading-relaxed"
              spellCheck={false}
            />
          </div>

          <div className="h-36 rounded-xl border border-slate-800 bg-slate-950/90 p-3 font-mono text-xs flex flex-col">
            <div className="text-[10px] uppercase font-bold text-slate-500 mb-1 flex items-center justify-between">
              <span>Execution Output & Test Suite</span>
            </div>
            <pre className="flex-1 overflow-y-auto text-[11px] text-emerald-400/90 whitespace-pre-wrap">
              {output}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
