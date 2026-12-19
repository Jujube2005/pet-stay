export default function OwnerDashboardLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f8f6f0] p-5 sm:p-8" aria-label="Loading Owner dashboard">
      <div className="h-10 w-36 rounded bg-[#eadfd7]" />
      <div className="mx-auto mt-12 max-w-6xl">
        <div className="h-9 w-64 rounded bg-[#eadfd7]" />
        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-[132px] rounded-2xl bg-white shadow-sm" />)}
        </div>
        <div className="mt-6 grid gap-5 xl:grid-cols-2">
          <div className="h-72 rounded-2xl bg-white shadow-sm" />
          <div className="h-72 rounded-2xl bg-white shadow-sm" />
        </div>
      </div>
    </main>
  );
}
