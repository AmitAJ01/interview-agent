"use client";

import * as React from "react";
import { useWorkspace } from "@/components/dashboard/workspace-context";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Sparkles,
  CheckCircle2,
} from "lucide-react";

export default function PracticePage() {
  const { activeJob } = useWorkspace();

  const questions = [
    {
      id: "q-1",
      category: "dsa",
      title: "Design a High-Throughput Token Bucket Rate Limiter",
      difficulty: "Medium",
      tags: ["Algorithms", "Concurrency", "Sliding Window"],
      description: "Implement a rate limiter class that handles bursts of API requests while strictly bounding request frequency per user.",
      completed: true,
    },
    {
      id: "q-2",
      category: "sql",
      title: "Optimize Multi-Tenant Transaction Balances Query",
      difficulty: "Hard",
      tags: ["PostgreSQL", "Window Functions", "Index Tuning"],
      description: "Given a high-volume ledger table, write an indexed query to retrieve real-time account balances without full-table locks.",
      completed: false,
    },
    {
      id: "q-3",
      category: "core_cs",
      title: "Distributed Consensus: Raft vs. Paxos Under Partition",
      difficulty: "Medium",
      tags: ["Distributed Systems", "Consensus", "Fault Tolerance"],
      description: "Explain how leader election behaves during a network split where 2 nodes are isolated from a 5-node cluster.",
      completed: true,
    },
    {
      id: "q-4",
      category: "role_specific",
      title: "Idempotent Webhook Delivery Architecture",
      difficulty: "Medium",
      tags: ["System Design", "Idempotency", "Payment APIs"],
      description: "Design an outbox pattern with exponential backoff for delivering payment events reliably to third-party merchant endpoints.",
      completed: false,
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Technical Practice Hub
          </h1>
          <p className="text-xs text-slate-400">
            Targeted problem sets calibrated for <span className="text-indigo-400 font-semibold">{activeJob?.title || "your target role"}</span>.
          </p>
        </div>

        <Button size="sm" variant="glow" className="self-start sm:self-auto text-xs">
          <Sparkles className="h-3.5 w-3.5 mr-1.5" />
          Generate New JD Problems
        </Button>
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Topics</TabsTrigger>
          <TabsTrigger value="dsa">DSA</TabsTrigger>
          <TabsTrigger value="sql">SQL & Databases</TabsTrigger>
          <TabsTrigger value="core_cs">Core CS</TabsTrigger>
          <TabsTrigger value="role_specific">Role-Specific</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-3 mt-4">
          {questions.map((q) => (
            <Card key={q.id} glow className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      q.difficulty === "Easy"
                        ? "success"
                        : q.difficulty === "Medium"
                        ? "warning"
                        : "danger"
                    }
                    className="text-[10px]"
                  >
                    {q.difficulty}
                  </Badge>
                  <h3 className="text-sm font-semibold text-white">{q.title}</h3>
                  {q.completed && (
                    <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Passed
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 max-w-2xl">{q.description}</p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {q.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="rounded bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300 border border-slate-700/60"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <Button size="sm" variant={q.completed ? "secondary" : "default"} className="text-xs">
                  {q.completed ? "Review Solution" : "Solve Problem"}
                </Button>
              </div>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
