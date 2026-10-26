import { JobDescription } from "@/types/database";

export interface MockDashboardData {
  metrics: {
    activeJDs: number;
    resumesAnalyzed: number;
    questionsPracticed: number;
    interviewsCompleted: number;
  };
  jobDescriptions: JobDescription[];
  skillsBreakdown: {
    skill: string;
    level: "strong" | "intermediate" | "needs_work";
    score: number;
    category: string;
  }[];
  recentActivity: {
    id: string;
    type: "jd_created" | "resume_analyzed" | "practice_completed" | "mock_interview";
    title: string;
    timestamp: string;
    badgeText: string;
  }[];
}

export const INITIAL_MOCK_JDS: JobDescription[] = [
  {
    id: "jd-1",
    user_id: "demo-user",
    title: "Senior Full-Stack Engineer",
    company: "Stripe",
    location: "San Francisco, CA (Hybrid)",
    employment_type: "Full-time",
    seniority_level: "Senior",
    status: "active",
    raw_text: `We are looking for a Senior Full-Stack Engineer to build scalable payment infrastructure and mission-critical developer dashboards.
    
Requirements:
- 5+ years of experience with React, TypeScript, and modern Node.js/Go backend services.
- Deep expertise in PostgreSQL, schema optimization, and distributed systems.
- Proven experience designing reliable REST and GraphQL APIs.
- Experience with payment processing, PCI compliance, and idempotency patterns is a plus.`,
    parsed_skills: ["React", "TypeScript", "Node.js", "PostgreSQL", "Distributed Systems", "REST API", "System Design"],
    requirements: [
      "5+ years professional software development experience",
      "Proficiency with modern frontend frameworks and backend microservices",
      "Strong database indexing and query optimization skills",
      "Track record of shipping production-grade financial software"
    ],
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "jd-2",
    user_id: "demo-user",
    title: "AI Systems Infrastructure Engineer",
    company: "Scale AI",
    location: "Remote (US)",
    employment_type: "Full-time",
    seniority_level: "Staff",
    status: "active",
    raw_text: `Scale is seeking a Systems Engineer to scale our LLM evaluation pipelines and model serving infrastructure.
    
Key Responsibilities:
- Optimize inference throughput and latency across heterogeneous GPU clusters.
- Design resilient asynchronous task queues using Redis, Kafka, and Python/Rust.
- Build automated benchmarking tools for foundation models and synthetic data generation.`,
    parsed_skills: ["Python", "PyTorch", "Kubernetes", "Kafka", "Rust", "LLMs", "Performance Optimization"],
    requirements: [
      "Extensive experience with distributed compute and container orchestration",
      "Understanding of transformer model architecture and inference bottlenecks",
      "Familiarity with CUDA and GPU memory management"
    ],
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: "jd-3",
    user_id: "demo-user",
    title: "Backend Core Platforms Engineer",
    company: "Datadog",
    location: "New York, NY",
    employment_type: "Full-time",
    seniority_level: "Mid-Level",
    status: "active",
    raw_text: `Join the telemetry pipeline team processing billions of events per second.
    
Requirements:
- Strong CS fundamentals in algorithms, concurrency, and memory management.
- Proficiency in Go or C++.
- Hands-on experience with time-series databases and high-throughput streaming architectures.`,
    parsed_skills: ["Go", "Distributed Systems", "Concurrency", "Kafka", "Time-series Databases", "Algorithms"],
    requirements: [
      "3+ years building high-throughput backend services",
      "Strong analytical and systems troubleshooting skills"
    ],
    created_at: new Date(Date.now() - 86400000 * 9).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 9).toISOString(),
  }
];

export const MOCK_DASHBOARD_DATA: MockDashboardData = {
  metrics: {
    activeJDs: 3,
    resumesAnalyzed: 2,
    questionsPracticed: 28,
    interviewsCompleted: 4,
  },
  jobDescriptions: INITIAL_MOCK_JDS,
  skillsBreakdown: [
    { skill: "Data Structures & Algorithms", level: "strong", score: 88, category: "Core CS" },
    { skill: "Distributed System Design", level: "intermediate", score: 74, category: "Architecture" },
    { skill: "PostgreSQL & Database Tuning", level: "strong", score: 82, category: "Databases" },
    { skill: "Behavioral & STAR Responses", level: "intermediate", score: 70, category: "Soft Skills" },
    { skill: "Concurrency & Concurrency Primitives", level: "needs_work", score: 58, category: "Systems" },
  ],
  recentActivity: [
    {
      id: "act-1",
      type: "mock_interview",
      title: "Completed Mock Interview: Stripe Systems Deep Dive",
      timestamp: "2 hours ago",
      badgeText: "Score: 84/100",
    },
    {
      id: "act-2",
      type: "practice_completed",
      title: "Solved: Rate Limiting Algorithm (Token Bucket)",
      timestamp: "Yesterday",
      badgeText: "DSA Medium",
    },
    {
      id: "act-3",
      type: "resume_analyzed",
      title: "Analyzed resume against Scale AI Systems Engineer",
      timestamp: "3 days ago",
      badgeText: "82% JD Match",
    },
    {
      id: "act-4",
      type: "jd_created",
      title: "Created workspace for Stripe Senior Full-Stack",
      timestamp: "4 days ago",
      badgeText: "Workspace Active",
    },
  ],
};
