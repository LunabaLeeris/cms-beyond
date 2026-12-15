export default function PublicPageLoading() {
  return (
    <div aria-busy="true" aria-label="Loading page" className="min-h-screen bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 py-12 animate-pulse lg:px-20">
        <div className="h-10 w-56 rounded bg-zinc-200" />
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="h-6 w-36 rounded-full bg-zinc-200" />
            <div className="h-12 w-full rounded bg-zinc-200" />
            <div className="h-20 w-5/6 rounded bg-zinc-100" />
          </div>
          <div className="h-72 rounded-xl bg-zinc-200" />
        </div>
      </div>
    </div>
  );
}
