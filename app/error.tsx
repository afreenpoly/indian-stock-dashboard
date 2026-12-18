"use client";
export default function ErrorState({ reset }: { reset: () => void }) {
  return (
    <main>
      <section role="alert">
        <h1>Couldn’t load this view</h1>
        <p>
          Check your connection and retry. Your previous entries remain private.
        </p>
        <button onClick={reset}>Retry</button>
      </section>
    </main>
  );
}
