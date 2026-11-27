"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { APP_NAME } from "@/lib/constants";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    if (!name.trim() || !email.includes("@") || password.length < 6) {
      setError("Complete all fields with a password of at least 6 characters.");
      return;
    }

    // Placeholder until Supabase Auth is wired in a later phase
    setStatusMessage(
      "Account registration arrives in a future phase. Return to the studio to start creating threads."
    );
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="mb-6 w-full max-w-[400px]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to {APP_NAME}</span>
        </Link>
      </div>

      <Card className="w-full max-w-[400px]">
        <CardHeader>
          <CardTitle>Create a {APP_NAME} account</CardTitle>
          <CardDescription>
            Save your conversational cuts and brand templates across sessions.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            <Input
              label="Full name"
              type="text"
              placeholder="Alex Mercer"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
            <Input
              label="Email"
              type="email"
              placeholder="director@studio.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />

            {error ? (
              <p className="text-xs text-red-500" role="alert">
                {error}
              </p>
            ) : null}

            {statusMessage ? (
              <p className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {statusMessage}
              </p>
            ) : null}

            <Button type="submit" variant="primary" className="w-full">
              Create account
            </Button>
          </CardContent>
        </form>

        <CardFooter className="text-xs text-[var(--text-secondary)]">
          <span>Already have an account?</span>
          <Link
            href="/login"
            className="font-medium text-[var(--accent-primary)] hover:underline"
          >
            Sign in
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
