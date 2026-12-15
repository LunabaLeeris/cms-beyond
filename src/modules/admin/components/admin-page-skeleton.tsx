export function AdminPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading page" className="flex flex-col gap-5 animate-pulse">
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-64 rounded bg-zinc-200" />
        <div className="h-9 w-36 rounded-md bg-zinc-200" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="h-24 rounded-xl border border-zinc-200 bg-zinc-100" />
        <div className="h-24 rounded-xl border border-zinc-200 bg-zinc-100" />
        <div className="h-24 rounded-xl border border-zinc-200 bg-zinc-100" />
        <div className="h-24 rounded-xl border border-zinc-200 bg-zinc-100" />
      </div>
      <div className="h-72 rounded-xl border border-zinc-200 bg-zinc-100" />
    </div>
  );
}
