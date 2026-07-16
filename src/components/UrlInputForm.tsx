"use client";

interface UrlInputFormProps {
  url: string;
  loading: boolean;
  onUrlChange: (url: string) => void;
  onSubmit: () => void;
}

export function UrlInputForm({ url, loading, onUrlChange, onSubmit }: UrlInputFormProps) {
  return (
    <form
      className="flex gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <input
        type="url"
        required
        placeholder="https://example.com"
        value={url}
        onChange={(event) => onUrlChange(event.target.value)}
        disabled={loading}
        className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:border-zinc-500 disabled:opacity-60"
      />
      <button
        type="submit"
        disabled={loading || !url.trim()}
        className="rounded-lg bg-zinc-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Scanning..." : "Scan"}
      </button>
    </form>
  );
}
