import { describe, it, expect } from "vitest";
import { retrieveRelevantPassages } from "@/lib/rag/retriever";
import { generateGroundedAnswer } from "@/lib/rag/generator";
import { EvaluationQueryCase } from "@/types/rag";

/**
 * Ground-truth evaluation benchmark queries mapped to expected source domains.
 */
const EVALUATION_BENCHMARK_SUITE: EvaluationQueryCase[] = [
  {
    query: "Explain PostgreSQL MVCC transaction isolation and snapshot read committed",
    expected_topics: ["dbms"],
    expected_sources: ["postgresql-mvcc-indexing"],
    is_answerable: true,
  },
  {
    query: "How does the TCP 3-way handshake work and handle connection teardown with FIN ACK?",
    expected_topics: ["networking"],
    expected_sources: ["mdn-http-tls-caching"],
    is_answerable: true,
  },
  {
    query: "Mitigating SQL injection and cross-site scripting according to OWASP",
    expected_topics: ["security"],
    expected_sources: ["owasp-appsec-cheatsheets"],
    is_answerable: true,
  },
  {
    query: "Apache Kafka partition rebalancing consumer group lag and log retention",
    expected_topics: ["distributed_systems"],
    expected_sources: ["apache-kafka-architecture"],
    is_answerable: true,
  },
  {
    query: "Cache invalidation strategies cache-aside write-through dual write problem",
    expected_topics: ["system_design"],
    expected_sources: ["google-sre-aws-reliability"],
    is_answerable: true,
  },
  {
    query: "What is the optimal technique to brew a double espresso with Ethiopian light roast beans?",
    expected_topics: [],
    expected_sources: [],
    is_answerable: false, // Intentionally unanswerable negative case
  },
];

describe("Phase 7: RAG System Evaluation & Benchmark Verification", () => {
  it("evaluates retrieval Recall@k and Precision@k across technical domains", async () => {
    let totalExpectedSources = 0;
    let retrievedExpectedSources = 0;
    let totalRetrieved = 0;
    let relevantRetrieved = 0;
    let queryLatencySum = 0;

    const answerableCases = EVALUATION_BENCHMARK_SUITE.filter((c) => c.is_answerable);

    for (const testCase of answerableCases) {
      const startTime = performance.now();
      const res = await retrieveRelevantPassages({
        query: testCase.query,
        top_k: 5,
        threshold: 0.20,
      });
      queryLatencySum += performance.now() - startTime;

      totalExpectedSources += testCase.expected_sources.length;
      totalRetrieved += res.passages.length;

      // Check which expected sources were recovered
      for (const expectedSrc of testCase.expected_sources) {
        if (res.passages.some((p) => p.source_id === expectedSrc)) {
          retrievedExpectedSources++;
        }
      }

      // Check how many of the top-k are relevant to the expected topics
      for (const p of res.passages) {
        // Find if passage's topic matches expected topics
        if (testCase.expected_topics.length === 0 || testCase.expected_sources.includes(p.source_id)) {
          relevantRetrieved++;
        }
      }
    }

    const recallAtK = totalExpectedSources > 0 ? retrievedExpectedSources / totalExpectedSources : 1.0;
    const precisionAtK = totalRetrieved > 0 ? relevantRetrieved / totalRetrieved : 1.0;
    const avgLatencyMs = queryLatencySum / answerableCases.length;

    // Benchmark targets:
    // Recall@5 >= 0.80 (80%)
    // Precision@5 >= 0.60 (60%)
    // Average Latency < 100ms
    expect(recallAtK).toBeGreaterThanOrEqual(0.8);
    expect(precisionAtK).toBeGreaterThanOrEqual(0.6);
    expect(avgLatencyMs).toBeLessThan(100);
  });

  it("verifies honest refusal and no-evidence handling for out-of-domain queries", async () => {
    const unanswerableCase = EVALUATION_BENCHMARK_SUITE.find((c) => !c.is_answerable)!;

    // Use a realistic threshold where unrelated queries fail to match technical corpus
    const retrieval = await retrieveRelevantPassages({
      query: unanswerableCase.query,
      top_k: 3,
      threshold: 0.70, // high threshold for strict relevance
    });

    const answer = await generateGroundedAnswer(unanswerableCase.query, retrieval.passages);

    expect(answer.grounding_status).toBe("no_relevant_evidence");
    expect(answer.citations.length).toBe(0);
    expect(answer.answer.toLowerCase()).toContain("no authoritative technical evidence");
  });

  it("achieves 100% citation validity rate by stripping ungrounded quotes", async () => {
    const retrieval = await retrieveRelevantPassages({
      query: "PostgreSQL MVCC transaction snapshot isolation",
      top_k: 3,
      threshold: 0.25,
    });

    const answer = await generateGroundedAnswer(
      "Explain PostgreSQL MVCC snapshot isolation",
      retrieval.passages
    );

    // Any citation retained in the answer must be 100% verified against retrieved passages
    for (const citation of answer.citations) {
      const matchingPassage = retrieval.passages.find((p) => p.chunk_id === citation.chunk_id);
      expect(matchingPassage).toBeDefined();
      expect(
        matchingPassage!.content.toLowerCase().includes(citation.quote_snippet.toLowerCase())
      ).toBe(true);
    }
  });
});
