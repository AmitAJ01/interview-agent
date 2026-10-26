import { computeContentHash } from "@/lib/rag/ingestion";
import { KnowledgeSource } from "@/types/rag";

export interface CuratedDocumentSeed {
  source: KnowledgeSource;
  rawContent: string;
}

/**
 * Verified Curated Knowledge Manifest
 * Authoritative, properly licensed technical documentation and educational sources
 * matching InterviewOS Phase 7 specifications.
 */
export const CURATED_SEED_SOURCES: CuratedDocumentSeed[] = [
  // 1. Algorithms & Data Structures - MIT OpenCourseWare 6.006
  {
    source: {
      id: "mit-6-006-hashing-bst",
      user_id: null,
      is_public: true,
      title: "MIT 6.006: Introduction to Algorithms — Hash Tables & Balanced Search Trees",
      publisher: "MIT OpenCourseWare (Prof. Erik Demaine, Prof. Srini Devadas)",
      canonical_url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/",
      topic: "dsa",
      document_type: "book_chapter",
      license_type: "Creative Commons Attribution-NonCommercial-ShareAlike 4.0 (CC BY-NC-SA 4.0)",
      verification_status: "canonical_verified",
      status: "indexed",
      version: "Spring 2020",
      content_hash: "",
      created_at: "2026-10-27T00:00:00Z",
      updated_at: "2026-10-27T00:00:00Z",
    },
    rawContent: `# MIT 6.006: Data Structures and Algorithmic Analysis

## 1. Asymptotic Complexity and Master Theorem
Asymptotic analysis quantifies the resource consumption (time and space) of algorithms independent of machine architecture.
- **Big-O Notation (O)** defines an asymptotic upper bound: f(n) = O(g(n)) if there exist positive constants c and n0 such that 0 <= f(n) <= c * g(n) for all n >= n0.
- **Big-Omega (Ω)** defines an asymptotic lower bound: f(n) = Ω(g(n)) means the algorithm requires at least proportional steps in the lower envelope.
- **Big-Theta (Θ)** denotes an asymptotically tight bound: f(n) = Θ(g(n)) when f(n) is bounded both above and below by g(n).
- **Divide-and-Conquer Recurrences**: The Master Theorem solves recurrences of the form T(n) = a * T(n/b) + f(n), where a >= 1 and b > 1 represent subproblem count and size contraction.
  - Case 1: If f(n) = O(n^(log_b(a) - ε)), then T(n) = Θ(n^(log_b(a))).
  - Case 2: If f(n) = Θ(n^(log_b(a)) * log^k(n)), then T(n) = Θ(n^(log_b(a)) * log^(k+1)(n)).
  - Case 3: If f(n) = Ω(n^(log_b(a) + ε)) and regularity condition holds, then T(n) = Θ(f(n)).

## 2. Hash Tables and Collision Resolution
A Hash Table implements an associative interface supporting search, insert, and delete operations in expected O(1) time.
- **Direct Addressing vs Hashing**: Direct addressing requires key universe U to fit directly in memory. Hashing maps universe U to m buckets via hash function h: U -> {0, ..., m-1}.
- **Collision Resolution by Chaining**: Each table bucket points to a linked list of entries that hash to the same index. Under simple uniform hashing, the load factor α = n/m bounds average chain length, guaranteeing O(1 + α) expected search time.
- **Open Addressing**: All items occupy slots directly in the array without pointer overhead. Collisions are handled via probing sequences:
  - Linear Probing: h(k, i) = (h'(k) + i) mod m. Suffers from primary clustering where contiguous occupied slots slow insertion and search.
  - Double Hashing: h(k, i) = (h1(k) + i * h2(k)) mod m. Eliminates clustering if h2(k) is relatively prime to table size m.
- **Table Resizing and Amortized Analysis**: When load factor α exceeds threshold (typically 0.75), the table reallocates to double capacity and rehashes all elements. Amortized cost per insertion remains O(1) via accounting or potential function arguments.

## 3. Balanced Binary Search Trees (AVL and Red-Black)
Unbalanced BSTs degrade to O(n) worst-case time for skewed sequential insertions. Balanced search trees maintain logarithmic depth guarantees.
- **AVL Tree Invariant**: For every node x, the heights of x's left and right subtrees differ by at most 1: |height(left) - height(right)| <= 1.
- **Tree Rotations**: Restores the balance factor after insertions or deletions in O(1) time:
  - Left Rotation and Right Rotation re-wire child and parent pointers without violating in-order traversal ordering.
  - Double Rotations (Left-Right and Right-Left) resolve zigzag imbalances when child and grandchild lean in opposite directions.
- **Operations Complexity**: AVL trees guarantee search, insert, and delete in strictly O(log n) worst-case time, with height bounded by 1.44 * log2(n).`,
  },

  // 2. Operating Systems - OSTEP (Remzi & Andrea Arpaci-Dusseau)
  {
    source: {
      id: "ostep-concurrency-persistence",
      user_id: null,
      is_public: true,
      title: "Operating Systems: Three Easy Pieces (OSTEP) — Concurrency, Locks & Semaphores",
      publisher: "Arpaci-Dusseau Books (Prof. Remzi H. Arpaci-Dusseau, Prof. Andrea C. Arpaci-Dusseau)",
      canonical_url: "https://pages.cs.wisc.edu/~remzi/OSTEP/",
      topic: "os",
      document_type: "book_chapter",
      license_type: "Free Online Educational Edition",
      verification_status: "canonical_verified",
      status: "indexed",
      version: "Version 1.10",
      content_hash: "",
      created_at: "2026-10-27T00:00:00Z",
      updated_at: "2026-10-27T00:00:00Z",
    },
    rawContent: `# Operating Systems: Three Easy Pieces (OSTEP)

## 1. Concurrency, Threads and Shared Memory
A thread represents an independent execution sequence with its own program counter and private stack, but sharing a common virtual address space and open file descriptors with other threads within the process.
- **Race Conditions**: Occurs when multiple execution threads access shared mutable state concurrently, and the final outcome depends on thread scheduling order.
- **Critical Sections**: Segments of code accessing shared state that must execute under mutual exclusion to ensure state invariants.
- **Atomic Operations**: Hardware-level atomic primitives (e.g. Test-and-Set, Compare-and-Swap, Load-Linked/Store-Conditional) prevent interleaved memory writes.

## 2. Lock Primitives and Synchronization Mechanisms
Locks provide mutual exclusion by allowing only one thread to enter a critical section at any given time.
- **Spinlocks**: Uses busy-waiting atomic loops (while (TestAndSet(&lock->flag, 1) == 1)). Efficient on multi-core systems when lock holds are extremely brief, but wasteful on single-core architectures due to CPU starvation.
- **Ticket Locks**: Provides fairness using atomic Fetch-and-Add to dispense turn tickets, ensuring first-come, first-served lock acquisition and preventing starvation.
- **Mutex with OS Sleep Support**: Uses OS-level sleep queues (e.g. futex in Linux). If the lock is held, the calling thread transitions to a waiting queue and relinquishes CPU timeslices.
- **Condition Variables**: An explicit queue that threads can sleep on when waiting for a condition to become true (pthread_cond_wait, pthread_cond_signal). Always requires an associated mutex and must be checked inside a while loop to safeguard against spurious wakeups.

## 3. Semaphores and Deadlock Prevention
A semaphore is an object with an integer value initialized to a positive quantity, manipulated atomically by wait() (P) and post() (V).
- **Binary Semaphores**: Initialized to 1 to act as mutual exclusion locks.
- **Counting Semaphores**: Initialized to N to regulate access to finite pools of resources (such as database connection pools or bounded buffers).
- **The Four Coffman Deadlock Conditions**:
  1. Mutual Exclusion: Threads claim exclusive control of resources.
  2. Hold and Wait: Threads holding allocated resources can request additional ones.
  3. No Preemption: Resources cannot be forcibly revoked from holding threads.
  4. Circular Wait: A closed chain of threads exists where each thread holds a resource requested by the next.
- **Deadlock Mitigation**: Eliminating circular wait through strict total order lock acquisition hierarchy is the standard engineering defense against deadlocks.`,
  },

  // 3. DBMS & SQL - PostgreSQL Official Documentation
  {
    source: {
      id: "postgresql-mvcc-indexing",
      user_id: null,
      is_public: true,
      title: "PostgreSQL Documentation: MVCC, Concurrency Control & Index Types",
      publisher: "The PostgreSQL Global Development Group",
      canonical_url: "https://www.postgresql.org/docs/current/",
      topic: "dbms",
      document_type: "official_docs",
      license_type: "PostgreSQL Licence (Open Source)",
      verification_status: "canonical_verified",
      status: "indexed",
      version: "PostgreSQL 16",
      content_hash: "",
      created_at: "2026-10-27T00:00:00Z",
      updated_at: "2026-10-27T00:00:00Z",
    },
    rawContent: `# PostgreSQL Official Documentation: Concurrency, MVCC and Indexing

## 1. Multi-Version Concurrency Control (MVCC)
PostgreSQL maintains data consistency through Multi-Version Concurrency Control rather than read locks. Each SQL statement sees a consistent snapshot of data as it existed at a specific logical timestamp.
- **Tuple Visibility Columns**:
  - \`xmin\`: The transaction ID (XID) that inserted the tuple.
  - \`xmax\`: The transaction ID that updated or deleted the tuple (0 if active/live).
- **Non-Blocking Reads**: Readers never block writers, and writers never block readers. An UPDATE creates a new version of the row with a new \`xmin\` and sets the previous row's \`xmax\`.
- **Vacuuming & Bloat**: Dead row versions (tuples with \`xmax\` committed before the oldest active transaction) must be reclaimed by VACUUM to prevent storage bloat and index degradation.

## 2. Transaction Isolation Levels and Anomalies
PostgreSQL implements three SQL standard transaction isolation levels:
- **Read Committed (Default)**: Each statement in the transaction sees a snapshot of data committed before that statement began. Suffers from Non-Repeatable Reads and Phantom Reads.
- **Repeatable Read**: The entire transaction operates on a single snapshot established at the beginning of the first non-transaction-control statement. Prevents Dirty Reads, Non-Repeatable Reads, and Phantoms. If an update conflict occurs with a concurrent committed transaction, PostgreSQL aborts with serialization failure (ERROR: could not serialize access).
- **Serializable (SSI)**: Uses Serializable Snapshot Isolation to detect conflicting Read-Write dependency cycles across transactions without table-level locking, ensuring exact serial execution equivalence.

## 3. Index Types and Query Optimization
PostgreSQL provides several specialized index access methods:
- **B-Tree Indexes**: Default self-balancing search tree suited for comparison operators (<, <=, =, >=, >) and range scans. Supports composite indexes with leftmost-prefix rules.
- **GIN (Generalized Inverted Index)**: Indexes composite items where single rows contain multiple keys (JSONB documents, full-text search, arrays). Fast lookups for containment operators (@>, ?, @@).
- **BRIN (Block Range Index)**: Stores min/max summaries for physical disk block ranges. Extremely lightweight for naturally ordered time-series data with sequential append patterns.
- **Index-Only Scans**: Occurs when all columns requested by a query are present in the index and the visibility map indicates the block contains only all-visible tuples, bypassing heap disk reads entirely.`,
  },

  // 4. Networking - MDN & RFC HTTP Semantics
  {
    source: {
      id: "mdn-http-tls-caching",
      user_id: null,
      is_public: true,
      title: "MDN Web Docs & RFC 9110: HTTP Semantics, Caching & TLS Security",
      publisher: "Mozilla Developer Network & IETF RFC Editor",
      canonical_url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides",
      topic: "networking",
      document_type: "official_docs",
      license_type: "Creative Commons Attribution-ShareAlike 2.5 (CC BY-SA 2.5)",
      verification_status: "canonical_verified",
      status: "indexed",
      version: "RFC 9110 / MDN 2024",
      content_hash: "",
      created_at: "2026-10-27T00:00:00Z",
      updated_at: "2026-10-27T00:00:00Z",
    },
    rawContent: `# MDN Web Docs & RFC 9110: HTTP Architecture and Protocols

## 1. HTTP Protocol Fundamentals and Methods
HTTP is an application-layer request-response protocol running over reliable transport (TCP or QUIC/UDP).
- **Safe Methods**: GET, HEAD, and OPTIONS must not modify server state.
- **Idempotent Methods**: PUT, DELETE, and safe methods can be executed multiple times with identical side-effects on the origin server. POST is non-idempotent by default.
- **Status Code Classes**:
  - 2xx Success: 200 OK, 201 Created, 204 No Content.
  - 3xx Redirection: 301 Moved Permanently, 304 Not Modified.
  - 4xx Client Errors: 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 429 Too Many Requests.
  - 5xx Server Errors: 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout.

## 2. HTTP Caching and Conditional Validation
Efficient HTTP caching reduces origin network traffic and perceived latency:
- **Cache-Control Directives**:
  - \`max-age=N\`: Resource freshness duration in seconds.
  - \`no-cache\`: Forces caches to validate with origin server before serving cached representations.
  - \`no-store\`: Prohibits caches from storing any version of the response to protect sensitive data.
  - \`stale-while-revalidate=N\`: Serves cached content immediately while asynchronously fetching fresh content in the background.
- **Validation Tokens**:
  - \`ETag\` (Entity Tag): Unique content hash representing specific resource representation.
  - \`If-None-Match\`: Conditional request header. If ETag matches, origin server returns 304 Not Modified with zero payload body.

## 3. TLS 1.3 Handshake and Transport Security
HTTPS encapsulates HTTP application data inside Transport Layer Security (TLS):
- **TLS 1.3 Latency Optimization**: Reduces handshake round-trips to 1-RTT (or 0-RTT session resumption) compared to 2-RTT in TLS 1.2.
- **Key Exchange**: Uses Ephemeral Diffie-Hellman (ECDHE) to ensure Perfect Forward Secrecy (PFS), guaranteeing that compromising server long-term private keys cannot decrypt recorded historical traffic.
- **CORS (Cross-Origin Resource Sharing)**: Browser security mechanism that governs cross-origin fetch requests using preflight \`OPTIONS\` requests and \`Access-Control-Allow-Origin\` headers.`,
  },

  // 5. Application Security - OWASP Cheat Sheet Series
  {
    source: {
      id: "owasp-appsec-cheatsheets",
      user_id: null,
      is_public: true,
      title: "OWASP Cheat Sheet Series: Authentication, Access Control & SQL Injection Defense",
      publisher: "OWASP Foundation",
      canonical_url: "https://cheatsheetseries.owasp.org/",
      topic: "security",
      document_type: "technical_standard",
      license_type: "Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)",
      verification_status: "canonical_verified",
      status: "indexed",
      version: "OWASP 2024",
      content_hash: "",
      created_at: "2026-10-27T00:00:00Z",
      updated_at: "2026-10-27T00:00:00Z",
    },
    rawContent: `# OWASP Application Security Architecture

## 1. SQL Injection Prevention
SQL Injection occurs when untrusted user input is concatenated directly into dynamic SQL query strings, allowing attackers to manipulate query structure.
- **Primary Defense (Parameterized Queries)**: Always use parameterized prepared statements or stored procedures. Database drivers separate SQL code from data parameters, ensuring input is treated strictly as literal values regardless of escape characters.
- **Secondary Defense (Object Relational Mappers)**: Use ORMs with parameterized binding by default, avoiding raw query concatenation or unsafe interpolation.
- **Least Privilege Principle**: Database connections must operate under service accounts restricted to minimal necessary table permissions (e.g. read-only accounts for reporting replicas).

## 2. Secure Authentication and Password Storage
Authentication establishes verifiable proof of user identity:
- **Password Hashing Algorithms**: Never use general-purpose cryptographic hash functions (MD5, SHA-256) for passwords due to extreme GPU vulnerability. Use memory-hard and compute-hard functions:
  - Argon2id: Recommended standard balancing resistance against side-channel and GPU cracking attacks.
  - bcrypt: Proven work-factor cost algorithm with per-user salt generation.
- **Multi-Factor Authentication (MFA)**: Enforces secondary out-of-band verification via TOTP (RFC 6238) or FIDO2/WebAuthn hardware tokens.
- **Session Management**: Session tokens must be cryptographically random with at least 128 bits of entropy, stored in \`HttpOnly\`, \`Secure\`, \`SameSite=Lax\` cookies to prevent client-side JavaScript theft via XSS.

## 3. Broken Access Control and IDOR Mitigation
Access control enforces authorization rules ensuring authenticated subjects only interact with authorized resources:
- **Insecure Direct Object References (IDOR)**: Occurs when applications expose direct database keys (e.g., \`/api/orders/123\`) without verifying that the requesting user owns that specific record.
- **Defense-in-Depth Authorization**:
  - Enforce ownership validation server-side at the service or query boundary (e.g., \`WHERE order_id = $1 AND user_id = $2\`).
  - Row Level Security (RLS) provides kernel-level database isolation, guaranteeing multi-tenant partition boundaries even if application queries omit filters.`,
  },

  // 6. Distributed Systems & Messaging - Apache Kafka
  {
    source: {
      id: "apache-kafka-architecture",
      user_id: null,
      is_public: true,
      title: "Apache Kafka Documentation: Partitioning, Consumer Groups & Exactly-Once Delivery",
      publisher: "The Apache Software Foundation",
      canonical_url: "https://kafka.apache.org/documentation/",
      topic: "distributed_systems",
      document_type: "official_docs",
      license_type: "Apache License 2.0",
      verification_status: "canonical_verified",
      status: "indexed",
      version: "Kafka 3.7",
      content_hash: "",
      created_at: "2026-10-27T00:00:00Z",
      updated_at: "2026-10-27T00:00:00Z",
    },
    rawContent: `# Apache Kafka Distributed Streaming Architecture

## 1. Partitions, Topics and Scalability
Kafka models data streams as distributed, partitioned, append-only commit logs:
- **Topics and Partitions**: A Topic is divided into one or more Partitions. Each partition is an ordered, immutable sequence of records where each record is assigned a monotonic sequential ID called an **offset**.
- **Partition Keys & Hashing**: Producers assign a message key. Default partitioners compute \`murmur2(key) mod num_partitions\`, ensuring all records with identical keys are routed to the exact same partition, preserving strict chronological ordering per entity.
- **Horizontal Scaling**: Partitions represent the fundamental unit of parallelism. Higher partition counts allow concurrent throughput across broker clusters and consumer instances.

## 2. Replication, Consistency and Leader Election
Kafka provides high fault tolerance through distributed leader-follower replication:
- **In-Sync Replicas (ISR)**: The set of replica brokers actively catching up with the partition leader's log within the \`replica.lag.time.max.ms\` threshold.
- **Producer Acks Configuration**:
  - \`acks=0\`: Producer does not wait for broker response (highest throughput, risk of message loss).
  - \`acks=1\`: Leader writes to local log and acknowledges immediately (vulnerable if leader crashes before replica replication).
  - \`acks=all\` (\`acks=-1\`): Leader waits until all in-sync replicas confirm writes, guaranteeing persistence if combined with \`min.insync.replicas >= 2\`.

## 3. Consumer Groups and Message Delivery Guarantees
Consumer instances coordinate consumption through Consumer Groups:
- **Group Rebalancing**: Each partition is assigned to exactly one consumer instance within a group at any given time. If an instance fails, the coordinator triggers rebalance to redistribute partitions.
- **Delivery Semantics**:
  - At-Most-Once: Offsets committed before processing records. If consumer crashes mid-processing, messages are lost.
  - At-Least-Once: Records processed before committing offsets. If consumer crashes mid-processing, duplicate delivery occurs.
  - Exactly-Once Semantics (EOS): Achieved via Kafka Transactions and Idempotent Producers (\`enable.idempotence=true\`), which assign producer IDs and sequence numbers to eliminate duplicates at broker ingestion.`,
  },

  // 7. System Design & Reliability - Google SRE & AWS Well-Architected
  {
    source: {
      id: "google-sre-aws-reliability",
      user_id: null,
      is_public: true,
      title: "Google SRE Book & AWS Well-Architected: Circuit Breakers, Cascading Failures & SLOs",
      publisher: "Google SRE Team / O'Reilly Media & Amazon Web Services",
      canonical_url: "https://sre.google/sre-book/table-of-contents/",
      topic: "system_design",
      document_type: "engineering_blog",
      license_type: "Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 (CC BY-NC-ND 4.0)",
      verification_status: "canonical_verified",
      status: "indexed",
      version: "SRE Book Edition 1",
      content_hash: "",
      created_at: "2026-10-27T00:00:00Z",
      updated_at: "2026-10-27T00:00:00Z",
    },
    rawContent: `# Google SRE & AWS Well-Architected: Resilient System Design

## 1. Reliability Metrics: SLIs, SLOs and Error Budgets
Site Reliability Engineering quantifies reliability through mathematical service contracts:
- **Service Level Indicator (SLI)**: A carefully defined quantitative measure of service performance (e.g. latency of successful HTTP requests, error rate over 1-minute windows).
- **Service Level Objective (SLO)**: Target reliability value for an SLI agreed upon with stakeholders (e.g. 99.9% of requests complete in < 200ms over 30 days).
- **Error Budget**: The allowable unreliability (100% - SLO). For a 99.9% SLO, the error budget is 0.1%. When error budgets are depleted, feature releases halt in favor of reliability engineering.

## 2. Mitigating Cascading Failures in Distributed Services
A cascading failure is a failure cascade that expands over time due to positive feedback loops across interconnected dependencies:
- **Server Overload & Queue Buildup**: When a service slows down, inbound requests queue up, consuming memory and thread pools. Subsequent timeouts cause clients to retry, multiplying inbound load.
- **Circuit Breaker Pattern**: Wraps network calls in a state machine (Closed, Open, Half-Open). If error rates exceed threshold, the circuit trips to Open, failing fast immediately without calling the struggling downstream service.
- **Exponential Backoff and Jitter**: Retries must apply randomized jitter (\`t = min(max_backoff, base * 2^attempt + random(0, jitter))\`) to prevent the "thundering herd" problem where synchronized clients flood recovered services simultaneously.
- **Deadline Propagation**: Upstream callers attach overall execution timeouts. If a deadline expires at step 2 of a 5-step pipeline, remaining steps abort immediately to conserve compute.

## 3. High Availability and Partition Tolerance
Resilient cloud architectures eliminate single points of failure across infrastructure zones:
- **Multi-AZ Redundancy**: Deploy active compute and database replicas across multiple physically isolated Availability Zones with independent power and networking.
- **Graceful Degradation & Shedding**: Under extreme load, systems should shed non-critical traffic (e.g. personalized recommendations) using priority queues to protect core transactional operations (e.g. payment processing).`,
  },
];

export const CURATED_SOURCES_MANIFEST = CURATED_SEED_SOURCES;

/**
 * Returns populated knowledge sources decorated with computed content hashes.
 */
export function getCuratedKnowledgeSources(): KnowledgeSource[] {
  return CURATED_SEED_SOURCES.map((seed) => ({
    ...seed.source,
    content_hash: computeContentHash(seed.rawContent),
  }));
}
