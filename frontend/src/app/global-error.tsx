"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="id">
      <body>
        <main>
          <h2>Terjadi kesalahan yang tidak terduga.</h2>
          <button onClick={reset}>Coba lagi</button>
        </main>
      </body>
    </html>
  );
}
