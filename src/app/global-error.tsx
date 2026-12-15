"use client";

import "./globals.css";

/**
 * Last-resort boundary for failures in the root layout itself, where the normal
 * shell is unavailable. It must render its own <html> and <body>.
 */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center p-6">
        <main className="max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="text-muted">
            The application could not be displayed. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            className="bg-accent text-accent-foreground min-h-11 rounded-md px-5 text-sm font-medium"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
