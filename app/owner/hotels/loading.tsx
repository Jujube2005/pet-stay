export default function OwnerHotelsLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f8f6f0] p-5 sm:p-8" aria-label="Loading your pet hotels">
      <div className="h-10 w-36 rounded bg-[#eadfd7]" />
      <div className="mx-auto mt-12 max-w-5xl">
        <div className="h-9 w-60 rounded bg-[#eadfd7]" />
        <div className="mt-8 grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index}>
              <div className="aspect-[1.55/1] rounded-2xl bg-[#deddda]" />
              <div className="mt-4 h-5 w-1/2 rounded bg-[#e6ded7]" />
              <div className="mt-2 h-4 w-2/3 rounded bg-[#e6ded7]" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
