"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { resetPasswordForEmail } from "@/lib/auth-actions";
import { ArrowLeft } from "lucide-react";

export default function ResetPasswordPage() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);
    const result = await resetPasswordForEmail(formData);

    if (result.success) {
      setSuccess(result.message || "Password reset instructions sent.");
    } else {
      setError(result.error || "Failed to initiate password reset.");
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Sign In
      </Link>

      <div className="space-y-2 text-center lg:text-left">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Reset Password
        </h1>
        <p className="text-xs text-slate-400">
          Enter your registered email address and we&apos;ll send you instructions to reset your password.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          {error}
        </Alert>
      )}

      {success && (
        <Alert variant="success" title="Reset Email Dispatched">
          {success}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Account Email"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="candidate@example.com"
          required
        />

        <Button
          type="submit"
          variant="default"
          isLoading={isLoading}
          className="w-full h-10 mt-2"
        >
          Send Reset Instructions
        </Button>
      </form>
    </div>
  );
}
