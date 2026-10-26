"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { signUpWithEmail } from "@/lib/auth-actions";
import { Check, X } from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState("");

  const hasLength = password.length >= 8;
  const hasNumber = /\d/.test(password);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    const formData = new FormData(e.currentTarget);
    const confirmPassword = formData.get("confirmPassword") as string;

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    if (!hasLength) {
      setError("Password must be at least 8 characters long.");
      setIsLoading(false);
      return;
    }

    const result = await signUpWithEmail(formData);

    if (result.success) {
      if (result.message) {
        setSuccessMessage(result.message);
      } else {
        router.push("/dashboard");
      }
    } else {
      setError(result.error || "Failed to create account.");
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      <div className="space-y-2 text-center lg:text-left">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Create your account
        </h1>
        <p className="text-xs text-slate-400">
          Start calibrating your technical interview preparation against actual job postings.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          {error}
        </Alert>
      )}

      {successMessage && (
        <Alert variant="success" title="Account Created">
          {successMessage}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          id="fullName"
          name="fullName"
          type="text"
          placeholder="Jane Doe"
          required
        />

        <Input
          label="Email Address"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="jane@example.com"
          required
        />

        <div className="space-y-1.5">
          <Input
            label="Password"
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            required
          />

          {/* Password strength checks */}
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] space-y-1 text-slate-400">
            <div className="flex items-center gap-1.5">
              {hasLength ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <X className="h-3.5 w-3.5 text-slate-500" />
              )}
              <span className={hasLength ? "text-slate-200" : ""}>
                Minimum 8 characters
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {hasNumber ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <X className="h-3.5 w-3.5 text-slate-500" />
              )}
              <span className={hasNumber ? "text-slate-200" : ""}>
                Contains at least one number
              </span>
            </div>
          </div>
        </div>

        <Input
          label="Confirm Password"
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          placeholder="Repeat your password"
          required
        />

        <Button
          type="submit"
          variant="glow"
          isLoading={isLoading}
          className="w-full h-10 mt-3"
        >
          Create Free Account
        </Button>
      </form>

      <div className="text-center text-xs text-slate-400">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-indigo-400 hover:text-indigo-300"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
