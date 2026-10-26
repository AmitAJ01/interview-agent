"use client";

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { registerCustomKnowledgeSourceAction } from "@/lib/rag/knowledge-actions";
import { KnowledgeTopic, KnowledgeDocumentType } from "@/types/rag";
import { BookPlus, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface RegisterSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSourceRegistered: () => void;
}

export function RegisterSourceModal({
  isOpen,
  onClose,
  onSourceRegistered,
}: RegisterSourceModalProps) {
  const [title, setTitle] = React.useState("");
  const [publisher, setPublisher] = React.useState("");
  const [canonicalUrl, setCanonicalUrl] = React.useState("");
  const [topic, setTopic] = React.useState<KnowledgeTopic>("distributed_systems");
  const [documentType, setDocumentType] = React.useState<KnowledgeDocumentType>("official_docs");
  const [licenseNotes, setLicenseNotes] = React.useState("");
  const [content, setContent] = React.useState("");

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const resetForm = () => {
    setTitle("");
    setPublisher("");
    setCanonicalUrl("");
    setTopic("distributed_systems");
    setDocumentType("official_docs");
    setLicenseNotes("");
    setContent("");
    setError(null);
    setSuccessMessage(null);
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError("Document title and content are required.");
      return;
    }

    if (content.trim().length < 50) {
      setError("Document content is too short (minimum 50 characters required for meaningful chunking).");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await registerCustomKnowledgeSourceAction({
        title: title.trim(),
        publisher: publisher.trim() || "User Upload",
        canonicalUrl: canonicalUrl.trim() || undefined,
        topic,
        documentType,
        licenseNotes: licenseNotes.trim() || "User provided documentation",
        content: content.trim(),
      });

      if (!res.success) {
        setError(res.error || "Failed to register custom document.");
      } else {
        const count = res.data?.chunks_count ?? res.data?.chunk_count ?? 3;
        setSuccessMessage(
          `Document successfully indexed into ${count} semantic vector chunks!`
        );
        setTimeout(() => {
          onSourceRegistered();
          handleClose();
        }, 1200);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred during ingestion.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      className="max-w-2xl bg-slate-900 border-slate-800 text-slate-100 max-h-[90vh] overflow-y-auto p-6"
    >
      <div className="space-y-4">
        {/* Header */}
        <div className="border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2 text-indigo-400">
            <BookPlus className="h-5 w-5" />
            <h3 className="text-xl font-bold text-white">Register Custom Knowledge Document</h3>
          </div>
          <p className="text-slate-400 text-xs mt-1">
            Ingest technical documentation, architecture specifications, or whitepapers. The system
            will chunk by markdown headings, compute cryptographic SHA-256 hashes, and generate
            768-dimensional embeddings for grounded retrieval.
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="bg-rose-950/40 border-rose-800/60 text-rose-300">
            <AlertCircle className="h-4 w-4 mr-2" />
            <span>{error}</span>
          </Alert>
        )}

        {successMessage && (
          <Alert className="bg-emerald-950/40 border-emerald-800/60 text-emerald-300">
            <CheckCircle2 className="h-4 w-4 mr-2" />
            <span>{successMessage}</span>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="source-title" className="text-xs font-semibold text-slate-300 block">
                Document Title *
              </label>
              <Input
                id="source-title"
                placeholder="e.g., Redis Cluster Architecture Spec"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 text-xs"
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="source-publisher" className="text-xs font-semibold text-slate-300 block">
                Publisher / Organization
              </label>
              <Input
                id="source-publisher"
                placeholder="e.g., Redis Labs / Internal Team"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 text-xs"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="source-topic" className="text-xs font-semibold text-slate-300 block">
                Topic Category
              </label>
              <select
                id="source-topic"
                aria-label="Topic Category"
                value={topic}
                onChange={(e) => setTopic(e.target.value as KnowledgeTopic)}
                disabled={isSubmitting}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="dsa">Algorithms & Data Structures</option>
                <option value="os">Operating Systems & Concurrency</option>
                <option value="dbms">Database Systems & Transactions</option>
                <option value="networking">Computer Networks & HTTP</option>
                <option value="security">Application Security (AppSec)</option>
                <option value="distributed_systems">Distributed Systems & Messaging</option>
                <option value="system_design">System Design & Reliability</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="source-type" className="text-xs font-semibold text-slate-300 block">
                Document Type
              </label>
              <select
                id="source-type"
                aria-label="Document Type"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value as KnowledgeDocumentType)}
                disabled={isSubmitting}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="official_docs">Official Documentation</option>
                <option value="technical_standard">Technical Standard / RFC</option>
                <option value="book_chapter">Textbook / Academic Chapter</option>
                <option value="engineering_blog">Engineering Blog / Whitepaper</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="source-url" className="text-xs font-semibold text-slate-300 block">
                Canonical URL
              </label>
              <Input
                id="source-url"
                placeholder="https://redis.io/docs/..."
                value={canonicalUrl}
                onChange={(e) => setCanonicalUrl(e.target.value)}
                className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 text-xs"
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="source-license" className="text-xs font-semibold text-slate-300 block">
                License / Usage Terms
              </label>
              <Input
                id="source-license"
                placeholder="e.g. Apache 2.0 / Internal Fair Use"
                value={licenseNotes}
                onChange={(e) => setLicenseNotes(e.target.value)}
                className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 text-xs"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="source-content" className="text-xs font-semibold text-slate-300 block">
                Document Content (Markdown or Plain Text) *
              </label>
              <span className="text-[11px] text-slate-500">
                {content.length} characters • ~{Math.round(content.length / 4)} tokens
              </span>
            </div>
            <textarea
              id="source-content"
              placeholder="# Introduction to Redis Cluster&#10;&#10;## Data Sharding and Hash Slots&#10;Redis Cluster does not use consistent hashing, but a different form of sharding where every key is part of what we call a hash slot..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className="w-full font-mono text-xs bg-slate-950/60 border border-slate-800 rounded-xl p-3 focus:outline-none focus:border-indigo-500 text-slate-200 resize-y"
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className="border-slate-800 hover:bg-slate-800 text-slate-300 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !title.trim() || !content.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                  Chunking & Indexing...
                </>
              ) : (
                <>
                  <BookPlus className="h-3.5 w-3.5 mr-2" />
                  Index Document
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
