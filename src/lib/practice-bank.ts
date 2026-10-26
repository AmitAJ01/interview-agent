import { PracticeQuestion } from "@/types/practice";

/**
 * Deterministic Question Bank for $0 cost, instant access, and offline operation.
 * Used when Gemini API is unconfigured, rate-limited, or when users practice offline.
 * Clearly labelled as Deterministic Question Bank to avoid claiming it is AI output.
 */
export const DETERMINISTIC_QUESTION_BANK: PracticeQuestion[] = [
  // ============================================================================
  // 1. DSA QUESTIONS
  // ============================================================================
  {
    id: "bank-dsa-1",
    job_id: null,
    category: "dsa",
    difficulty: "medium",
    question_type: "coding",
    title: "High-Throughput Sliding Window Rate Limiter",
    prompt: `Design a thread-safe RateLimiter class that bounds API requests to a maximum of 'maxRequests' within a rolling window of 'windowSizeInSeconds'.

Your implementation must accurately account for sub-second timestamps and reject requests that exceed the capacity without unbounded memory growth.`,
    constraints: [
      "1 <= maxRequests <= 100,000",
      "1 <= windowSizeInSeconds <= 3600",
      "Timestamps arrive in non-decreasing order (monotonic clock).",
      "Memory complexity must be bounded by O(maxRequests).",
    ],
    examples: [
      {
        input: "RateLimiter(maxRequests=3, windowSizeInSeconds=1); isAllowed(100); isAllowed(200); isAllowed(500); isAllowed(1050);",
        output: "[true, true, true, true]",
        explanation: "The first 3 requests are accepted. At t=1050ms, the request at t=100ms has expired, allowing the fourth request.",
      },
      {
        input: "RateLimiter(maxRequests=2, windowSizeInSeconds=5); isAllowed(1); isAllowed(2); isAllowed(3);",
        output: "[true, true, false]",
        explanation: "The third request at t=3s exceeds capacity of 2 requests in the 5-second window and is rejected.",
      },
    ],
    starter_code: {
      typescript: `class SlidingWindowRateLimiter {
  private maxRequests: number;
  private windowSizeMs: number;
  private timestamps: number[] = [];

  constructor(maxRequests: number, windowSizeInSeconds: number) {
    this.maxRequests = maxRequests;
    this.windowSizeMs = windowSizeInSeconds * 1000;
  }

  /**
   * Evaluates if a request at the given epoch millisecond timestamp is allowed.
   */
  public isAllowed(nowMs: number): boolean {
    // TODO: Clean expired timestamps and check boundary
    return false;
  }
}`,
      python: `from collections import deque

class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int, window_size_in_seconds: int):
        self.max_requests = max_requests
        self.window_size_ms = window_size_in_seconds * 1000
        self.timestamps = deque()

    def is_allowed(self, now_ms: int) -> bool:
        # TODO: Evict expired timestamps and evaluate
        pass`,
    },
    test_cases: [
      {
        id: "tc-1",
        input: "limit=2, window=1s, timestamps=[100, 200, 300]",
        expected_output: "[true, true, false]",
        explanation: "Third call rejected due to limit of 2.",
      },
      {
        id: "tc-2",
        input: "limit=2, window=1s, timestamps=[100, 1200]",
        expected_output: "[true, true]",
        explanation: "Second call arrives after window expiry.",
      },
    ],
    hints: [
      "Use a queue or circular buffer to store timestamps of currently accepted requests.",
      "At every new request, first pop all timestamps older than (nowMs - windowSizeMs). Then check queue length against maxRequests.",
    ],
    solution_explanation: `### Sliding Window Rate Limiter Solution

**Algorithm:**
1. Maintain a double-ended queue (\`deque\`) of timestamps representing accepted requests.
2. When \`isAllowed(nowMs)\` is called:
   - While the queue is not empty and \`queue.front() <= nowMs - windowSizeMs\`, dequeue the expired timestamp.
   - If \`queue.length < maxRequests\`, append \`nowMs\` to the queue and return \`true\`.
   - Otherwise, return \`false\`.

**Complexity:**
- **Time Complexity:** Amortized $O(1)$ per request because each timestamp is pushed and popped at most once.
- **Space Complexity:** $O(K)$ where $K$ is \`maxRequests\`.

**Production Note:**
In distributed systems (e.g. Redis), the sliding window log can be implemented using Redis Sorted Sets (\`ZREMRANGEBYSCORE\` + \`ZCARD\` + \`ZADD\`) executed within a pipeline or Lua script for atomicity.`,
    tags: ["Sliding Window", "Queue", "Concurrency", "System Design"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },
  {
    id: "bank-dsa-2",
    job_id: null,
    category: "dsa",
    difficulty: "hard",
    question_type: "coding",
    title: "LRU Cache with Per-Key TTL Expiry",
    prompt: `Implement a Least Recently Used (LRU) Cache that supports \`get\` and \`put\` operations in $O(1)$ time, enhanced with a per-entry Time-To-Live (TTL) in milliseconds.

If a key has expired upon access, it must be evicted immediately and return -1. When cache capacity is exceeded, evict the least recently accessed non-expired key.`,
    constraints: [
      "1 <= capacity <= 50,000",
      "0 <= key, value <= 10^9",
      "1 <= ttlMs <= 10^8",
      "All get and put invocations must run in O(1) average time.",
    ],
    examples: [
      {
        input: "cache = new LRUTTLCache(2); cache.put(1, 10, ttl=1000); cache.get(1);",
        output: "10",
        explanation: "Key 1 is accessed before TTL expires.",
      },
    ],
    starter_code: {
      typescript: `class LRUTTLCache {
  private capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
  }

  get(key: number, nowMs: number): number {
    return -1;
  }

  put(key: number, value: number, ttlMs: number, nowMs: number): void {
    // TODO: Implement O(1) doubly linked list + hash map
  }
}`,
    },
    test_cases: [
      {
        id: "tc-lru-1",
        input: "cap=2, put(1,100,500,t=0), get(1, t=600)",
        expected_output: "-1",
        explanation: "Key 1 expired at t=500ms.",
      },
    ],
    hints: [
      "Combine a Doubly Linked List with a Hash Map where each node stores key, value, and expireAt timestamp.",
      "On get(), verify if nowMs >= node.expireAt. If expired, delete the node from map and list and return -1.",
    ],
    solution_explanation: `### LRU with TTL Internals
- **Doubly Linked List** guarantees $O(1)$ node removal and insertion to the head (most recently used).
- **Hash Map** maps \`key -> Node\` for $O(1)$ lookup.
- **Lazy Expiry:** Checking \`nowMs >= node.expireAt\` during \`get\` avoids expensive background cleanup threads while preserving strict correctness.`,
    tags: ["Doubly Linked List", "Hash Map", "LRU", "Memory Management"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },
  {
    id: "bank-dsa-3",
    job_id: null,
    category: "dsa",
    difficulty: "easy",
    question_type: "mcq",
    title: "QuickSelect Average vs Worst-Case Time Complexity",
    prompt: `What are the average-case and worst-case time complexities of the QuickSelect algorithm (Hoare's selection algorithm) for finding the k-th smallest element in an unsorted array of size N?`,
    constraints: ["Standard randomized pivot selection."],
    examples: [],
    test_cases: [],
    mcq_options: [
      { id: "A", text: "Average: O(N log N), Worst-case: O(N^2)" },
      { id: "B", text: "Average: O(N), Worst-case: O(N^2)" },
      { id: "C", text: "Average: O(N), Worst-case: O(N log N)" },
      { id: "D", text: "Average: O(log N), Worst-case: O(N)" },
    ],
    correct_answer: "B",
    hints: [
      "Unlike QuickSort which recurses on both partitions, QuickSelect only recurses into one half: N + N/2 + N/4 + ...",
      "Geometric series sum for N + N/2 + N/4 + ... converges to 2N.",
    ],
    solution_explanation: `**Correct Option: B (Average: O(N), Worst-case: O(N^2))**

**Rationale:**
- **Average Case:** QuickSelect only explores one partition. On average, problem size reduces by half at each step:
  $$T(N) = N + N/2 + N/4 + N/8 + \\dots = N \\sum_{i=0}^{\\infty} (1/2)^i = 2N = O(N)$$
- **Worst Case:** If the pivot is consistently the minimum or maximum element (e.g. sorted input with naive pivot), the reduction is only 1 element per step:
  $$T(N) = N + (N-1) + (N-2) + \\dots + 1 = O(N^2)$$`,
    tags: ["Time Complexity", "QuickSelect", "Algorithms"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },

  // ============================================================================
  // 2. CORE CS QUESTIONS (OS, DBMS, OOP, NETWORKS)
  // ============================================================================
  {
    id: "bank-core-1",
    job_id: null,
    category: "core_cs",
    difficulty: "medium",
    question_type: "conceptual",
    title: "OS Virtual Memory: Page Faults & TLB Miss Resolution",
    prompt: `Explain the complete sequence of events when a CPU executing user code encounters a Translation Lookaside Buffer (TLB) miss, followed by a Page Fault.

Discuss:
1. Difference between a minor (soft) page fault and major (hard) page fault.
2. Role of the Page Table Base Register (CR3 on x86) and multi-level page tables.
3. Why major page faults severely degrade latency in high-throughput services.`,
    constraints: ["Provide concrete architectural details rather than high-level definitions."],
    examples: [],
    test_cases: [],
    hints: [
      "Start from MMU looking up the virtual address in TLB.",
      "Distinguish memory-mapped page cache hits (minor) from disk I/O reads (major).",
    ],
    solution_explanation: `### Sequence of Events: TLB Miss to Page Fault

1. **TLB Miss Walk:**
   - The Memory Management Unit (MMU) checks the TLB for the Virtual Page Number (VPN) to Physical Frame Number (PFN) mapping.
   - On a TLB miss, the MMU or OS page table walker traverses the multi-level page table (starting at CR3).
   - If the Page Table Entry (PTE) has the 'Present' bit cleared ($P=0$), the MMU triggers a CPU interrupt vector 14 (Page Fault Exception).

2. **Minor vs Major Page Fault:**
   - **Minor (Soft) Fault:** The page is already in physical RAM (e.g., in the OS page cache or shared library), but the process page table does not have it mapped yet. The OS simply updates the PTE and flushes the TLB. No disk I/O is performed.
   - **Major (Hard) Fault:** The page is not in physical memory (it is in swap or an unread region of an executable/data file on disk). The OS must context-switch the faulting process, issue asynchronous block I/O to the NVMe/SSD, wait for DMA transfer, update the PTE, and mark the thread runnable.

3. **Latency Impact:**
   - RAM access is ~50-100 nanoseconds.
   - Major page faults require NVMe/SSD reads taking 10-100 microseconds (or milliseconds on magnetic storage), representing a 1,000x to 10,000x latency penalty that causes tail latency spikes (p99/p99.9).`,
    tags: ["Operating Systems", "Virtual Memory", "MMU", "Paging"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },
  {
    id: "bank-core-2",
    job_id: null,
    category: "core_cs",
    difficulty: "medium",
    question_type: "mcq",
    title: "DBMS ACID: Read Committed vs Repeatable Read Anomalies",
    prompt: `Under standard ANSI SQL transaction isolation levels, which concurrency anomaly is prevented by the Repeatable Read isolation level that is STILL permitted under Read Committed?`,
    constraints: [],
    examples: [],
    test_cases: [],
    mcq_options: [
      { id: "A", text: "Dirty Read (reading uncommitted changes from another transaction)" },
      { id: "B", text: "Non-Repeatable Read (re-reading the same row returns modified values)" },
      { id: "C", text: "Lost Update (concurrent updates overwriting without lock)" },
      { id: "D", text: "Dirty Write (overwriting uncommitted data)" },
    ],
    correct_answer: "B",
    hints: [
      "Read Committed guarantees that transactions only read committed rows, but consecutive reads of the same row can observe commits from other concurrent transactions.",
    ],
    solution_explanation: `**Correct Option: B (Non-Repeatable Read)**

**Rationale:**
- **Dirty Reads** are prevented at *Read Committed* and all higher levels.
- At **Read Committed**, a transaction taking two identical SELECTs on row $R$ will see new values if another transaction modifies and commits $R$ in between (Non-Repeatable Read).
- **Repeatable Read** takes a snapshot at the start of the transaction (in MVCC databases like PostgreSQL) or holds read locks until transaction completion, ensuring the same row yields identical values on subsequent reads.`,
    tags: ["DBMS", "ACID", "Transactions", "Isolation Levels"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },
  {
    id: "bank-core-3",
    job_id: null,
    category: "core_cs",
    difficulty: "hard",
    question_type: "conceptual",
    title: "HTTP/2 vs HTTP/3: Head-of-Line (HoL) Blocking Resolution",
    prompt: `Compare how HTTP/2 and HTTP/3 handle Head-of-Line (HoL) blocking.

Specifically explain:
1. How HTTP/2 solved Application-layer HoL blocking present in HTTP/1.1 via multiplexed binary frames.
2. Why HTTP/2 still suffers from Transport-layer HoL blocking over TCP when packet loss occurs.
3. How HTTP/3 with QUIC over UDP completely decouples streams at the transport layer.`,
    constraints: ["Explain TCP packet sequence numbers vs QUIC packet numbers."],
    examples: [],
    test_cases: [],
    hints: [
      "In TCP, the byte stream is ordered. If packet 2 is lost, packets 3 and 4 cannot be delivered to application space even if they belong to different HTTP/2 streams.",
    ],
    solution_explanation: `### HTTP/2 vs HTTP/3 Head-of-Line (HoL) Blocking

1. **HTTP/1.1 to HTTP/2:**
   - HTTP/1.1 suffered from application-level HoL blocking: only one request/response could traverse a TCP connection at a time (pipelining was rarely enabled).
   - HTTP/2 introduced **binary framing** and **stream multiplexing**, allowing thousands of concurrent requests over a single TCP connection.

2. **The TCP HoL Bottleneck in HTTP/2:**
   - TCP views data as an opaque, ordered byte stream identified by contiguous sequence numbers.
   - If a single TCP segment containing a frame for Stream 1 is dropped on the network, the operating system's TCP receive buffer *stalls all subsequent bytes* (including frames for Stream 2, 3, and 4) until the missing segment is retransmitted.
   - Therefore, a single dropped packet degrades latency for ALL multiplexed streams on that connection.

3. **HTTP/3 and QUIC Solution:**
   - HTTP/3 operates over **QUIC**, which runs on top of UDP.
   - QUIC implements flow control and loss detection *per stream* rather than globally per connection.
   - If a packet containing Stream 1 data is dropped, Stream 2 and Stream 3 continue processing immediately without waiting for Stream 1's retransmission.`,
    tags: ["Computer Networks", "HTTP/2", "HTTP/3", "QUIC", "TCP"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },

  // ============================================================================
  // 3. SQL & DATABASE QUESTIONS
  // ============================================================================
  {
    id: "bank-sql-1",
    job_id: null,
    category: "sql",
    difficulty: "medium",
    question_type: "coding",
    title: "7-Day Rolling Revenue per Merchant with Window Functions",
    prompt: `Write an efficient PostgreSQL query to calculate the 7-day rolling revenue for each merchant from a ledger transactions table.

Table schema:
\`\`\`sql
CREATE TABLE merchant_transactions (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL,
    transaction_date DATE NOT NULL,
    amount_cents BIGINT NOT NULL
);
\`\`\`

Requirements:
1. Output \`merchant_id\`, \`transaction_date\`, daily total revenue (\`daily_revenue\`), and the 7-day rolling sum (\`rolling_7d_revenue\`).
2. Order output by \`merchant_id\` ascending, \`transaction_date\` ascending.`,
    constraints: [
      "Ensure proper handling of multiple transactions on the same day.",
      "Use window framing syntax: ROWS or RANGE BETWEEN.",
    ],
    examples: [
      {
        input: "merchant_transactions with multiple transactions per day",
        output: "merchant_id | transaction_date | daily_revenue | rolling_7d_revenue",
        explanation: "Aggregates to daily level first, then applies window function.",
      },
    ],
    starter_code: {
      sql: `-- Write your PostgreSQL query below:
WITH daily_totals AS (
    SELECT
        merchant_id,
        transaction_date,
        SUM(amount_cents) AS daily_revenue
    FROM merchant_transactions
    GROUP BY merchant_id, transaction_date
)
SELECT
    merchant_id,
    transaction_date,
    daily_revenue,
    -- TODO: Add 7-day rolling window function
FROM daily_totals
ORDER BY merchant_id, transaction_date;`,
    },
    test_cases: [
      {
        id: "tc-sql-1",
        input: "Merchant A with dates 2026-10-01 to 2026-10-10",
        expected_output: "Correct rolling sums bounded by 6 preceding rows",
      },
    ],
    hints: [
      "First group by merchant_id and transaction_date in a CTE to avoid inflating window counts.",
      "Use SUM(daily_revenue) OVER (PARTITION BY merchant_id ORDER BY transaction_date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW).",
    ],
    solution_explanation: `### Optimal SQL Solution

\`\`\`sql
WITH daily_totals AS (
    SELECT
        merchant_id,
        transaction_date,
        SUM(amount_cents) AS daily_revenue
    FROM merchant_transactions
    GROUP BY merchant_id, transaction_date
)
SELECT
    merchant_id,
    transaction_date,
    daily_revenue,
    SUM(daily_revenue) OVER (
        PARTITION BY merchant_id 
        ORDER BY transaction_date 
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS rolling_7d_revenue
FROM daily_totals
ORDER BY merchant_id, transaction_date;
\`\`\`

**Index Optimization:**
Create a composite index on \`(merchant_id, transaction_date, amount_cents)\` to allow an index-only scan for the aggregation CTE.`,
    tags: ["PostgreSQL", "Window Functions", "CTE", "Financial Ledgers"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },
  {
    id: "bank-sql-2",
    job_id: null,
    category: "sql",
    difficulty: "medium",
    question_type: "mcq",
    title: "PostgreSQL B-Tree Index: Covering Indexes & INCLUDE Clause",
    prompt: `In PostgreSQL 11+, what is the key performance benefit of using a covering index with the \`INCLUDE\` clause (e.g., \`CREATE INDEX idx ON orders (customer_id) INCLUDE (total_amount, status);\`) over a composite index on all three columns?`,
    constraints: [],
    examples: [],
    test_cases: [],
    mcq_options: [
      { id: "A", text: "The included columns can be filtered with WHERE total_amount > 100 using index seek" },
      { id: "B", text: "The index payload allows Index-Only Scans while non-key columns are stored only in leaf pages, keeping B-tree internal branch pages smaller and shallower" },
      { id: "C", text: "It bypasses the WAL (Write-Ahead Logging) write on INSERT operations" },
      { id: "D", text: "It automatically partitions the orders table based on status" },
    ],
    correct_answer: "B",
    hints: [
      "The INCLUDE clause separates search key attributes (which guide the tree traversal) from payload attributes (which are only needed at the leaf level for projection).",
    ],
    solution_explanation: `**Correct Option: B**

**Rationale:**
- Columns listed in \`INCLUDE\` are **not part of the B-Tree search key**. They are omitted from upper intermediate branch pages and stored strictly in the leaf nodes.
- This keeps intermediate index pages compact, packing more keys per 8KB page and reducing tree height (fewer buffer hits during traversal).
- When a query executes \`SELECT total_amount, status FROM orders WHERE customer_id = $1\`, PostgreSQL can perform an **Index-Only Scan** without touching the heap table pages (provided the visibility map indicates the pages are all-visible).`,
    tags: ["PostgreSQL", "Indexing", "Covering Index", "B-Tree"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },

  // ============================================================================
  // 4. ROLE-SPECIFIC & SYSTEM DESIGN QUESTIONS
  // ============================================================================
  {
    id: "bank-role-1",
    job_id: null,
    category: "role_specific",
    difficulty: "hard",
    question_type: "conceptual",
    title: "Transactional Outbox Pattern with Kafka Event Streaming",
    prompt: `In a microservices architecture, how does the Transactional Outbox Pattern resolve the dual-write problem between updating an RDBMS database and publishing an event to Apache Kafka?

Detail:
1. The exact failure modes of naive dual-writes (DB commit succeeds but Kafka producer fails, or vice versa).
2. The schema and lifecycle of the \`outbox\` table.
3. Polling publisher vs CDC (Change Data Capture like Debezium) for relaying events.
4. How consumer idempotency protects against at-least-once delivery duplicates.`,
    constraints: ["Ground the answer in distributed transactional guarantees."],
    examples: [],
    test_cases: [],
    hints: [
      "Relational databases do not participate in 2-Phase Commit (2PC) with Kafka brokers.",
      "Inserting into the outbox table occurs inside the SAME local database transaction as the business entity update.",
    ],
    solution_explanation: `### Transactional Outbox Pattern Architecture

1. **The Dual-Write Problem:**
   - Naively executing: \`await db.orders.create()\`; followed by \`await kafkaProducer.send()\` lacks atomicity.
   - If the application crashes or network partitions before Kafka ACK, the DB is updated but events are lost.
   - If Kafka send occurs before DB commit and DB fails, downstream consumers process ghost data.

2. **The Outbox Solution:**
   - Within the same ACID transaction:
     \`\`\`sql
     BEGIN;
     INSERT INTO orders (id, customer_id, total) VALUES (...);
     INSERT INTO outbox (id, aggregate_type, aggregate_id, payload, created_at) VALUES (...);
     COMMIT;
     \`\`\`
   - Local DB atomicity guarantees that an order is NEVER created without an outbox event.

3. **Message Relay Mechanism:**
   - **Change Data Capture (CDC / Debezium):** Reads the database Write-Ahead Log (WAL) directly. Zero polling overhead on the database and near real-time latency.
   - **Polling Publisher:** Queries \`SELECT * FROM outbox WHERE processed = false LIMIT 100 FOR UPDATE SKIP LOCKED\`. Simple to deploy but imposes periodic query load.

4. **Consumer Idempotency:**
   - Kafka guarantees **at-least-once delivery**.
   - Consumers must maintain an \`idempotency_keys\` table with unique constraints or use database upserts to prevent duplicate execution when retries occur.`,
    tags: ["System Design", "Microservices", "Kafka", "Outbox Pattern", "Idempotency"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },
  {
    id: "bank-role-2",
    job_id: null,
    category: "role_specific",
    difficulty: "medium",
    question_type: "conceptual",
    title: "Idempotent Payment API Design with PostgreSQL Locking",
    prompt: `Design an idempotent payment charge endpoint (\`POST /v1/charges\`) that accepts an \`Idempotency-Key\` HTTP header.

Explain:
1. How to prevent race conditions when two identical charge requests with the same idempotency key arrive concurrently within milliseconds.
2. The schema of the idempotency record (including status, request hash, response payload, and expiry).
3. How to return the cached response without re-executing credit card charges.`,
    constraints: ["Must handle in-flight state (first request still executing when duplicate arrives)."],
    examples: [],
    test_cases: [],
    hints: [
      "Use unique constraint on (user_id, idempotency_key).",
      "Status transition: 'processing' -> 'completed' or 'failed'. If status is 'processing', return 409 Conflict or wait on lock.",
    ],
    solution_explanation: `### Idempotent API Design

1. **Schema Design:**
   \`\`\`sql
   CREATE TABLE idempotency_keys (
       key TEXT PRIMARY KEY,
       user_id UUID NOT NULL,
       request_hash TEXT NOT NULL,
       status TEXT NOT NULL CHECK (status IN ('started', 'succeeded', 'failed')),
       response_code INTEGER,
       response_body JSONB,
       created_at TIMESTAMPTZ DEFAULT NOW(),
       expires_at TIMESTAMPTZ NOT NULL
   );
   \`\`\`

2. **Concurrency Control:**
   - On request arrival, compute SHA-256 hash of payload.
   - Attempt atomic insert:
     \`\`\`sql
     INSERT INTO idempotency_keys (key, user_id, request_hash, status, expires_at)
     VALUES ($1, $2, $3, 'started', NOW() + INTERVAL '24 hours')
     ON CONFLICT (key) DO NOTHING;
     \`\`\`
   - If row already exists:
     - Check \`request_hash\`: If different, return 400 Bad Request (key reused with different payload).
     - If \`status = 'succeeded'\`, return cached \`response_code\` and \`response_body\`.
     - If \`status = 'started'\`, return 409 Conflict or wait with timeout.`,
    tags: ["API Design", "Payments", "Idempotency", "Concurrency"],
    created_at: new Date().toISOString(),
    is_ai_generated: false,
    source_label: "Deterministic Question Bank ($0 Free-Tier)",
  },
];
