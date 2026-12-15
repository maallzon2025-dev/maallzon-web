/* Placeholders shown at once after a tap, while the real page is still on its way (used by loading.tsx). */

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[18px] border border-line bg-white">
      <div className="aspect-square p-3 md:aspect-[4/3] lg:aspect-[3/2]"><div className="skel h-full w-full" /></div>
      <div className="space-y-2 p-3 sm:p-4">
        <div className="skel h-3.5 w-4/5" />
        <div className="skel h-3.5 w-1/2" />
        <div className="flex items-end justify-between pt-2"><div className="skel h-6 w-20" /><div className="skel h-9 w-9 !rounded-full" /></div>
      </div>
    </div>
  );
}

/** Phone pages with their own top bar (shop, search, cart): the bar's outline, as the store header is hidden there. */
function PhoneBarSkeleton() {
  return (
    <div className="-mx-4 mb-3 flex h-14 items-center gap-3 border-b border-line bg-white px-3 md:hidden">
      <div className="skel h-9 w-9 shrink-0 !rounded-full" />
      <div className="skel h-6 w-40" />
    </div>
  );
}

export function GridSkeleton({ count = 6, title = true, appBar = false }: { count?: number; title?: boolean; appBar?: boolean }) {
  return (
    <div className={`container-mz pb-16 md:pt-6 ${appBar ? "" : "pt-3"}`} aria-busy="true">
      {appBar && <PhoneBarSkeleton />}
      {title && (
        <>
          <div className={`skel h-9 w-48 md:h-12 md:w-72 ${appBar ? "max-md:hidden" : ""}`} />
          <div className={`mt-4 flex gap-2 overflow-hidden ${appBar ? "max-md:mt-0" : ""}`}>
            {[0, 1, 2, 3].map((k) => <div key={k} className="skel h-9 w-24 shrink-0 !rounded-full" />)}
          </div>
        </>
      )}
      {appBar && (
        <div className="mt-3 flex gap-2 md:hidden">
          <div className="skel h-11 flex-1 !rounded-xl" />
          <div className="skel h-11 flex-1 !rounded-xl" />
        </div>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: count }, (_, k) => <CardSkeleton key={k} />)}
      </div>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="container-mz pb-28 md:pb-16 md:pt-6" aria-busy="true">
      <section className="grid gap-5 md:gap-8 lg:grid-cols-2">
        {/* phones: full-width square photo, as on the product page */}
        <div className="-mx-4 aspect-square border-b border-line bg-white p-[9%] md:hidden"><div className="skel h-full w-full" /></div>
        <div className="aspect-[5/4] rounded-[22px] border border-line bg-white p-[8%] max-md:hidden"><div className="skel h-full w-full" /></div>
        <div>
          <div className="skel h-6 w-28 !rounded-full" />
          <div className="skel mt-4 h-9 w-11/12 sm:h-12" />
          <div className="skel mt-2 h-9 w-2/3 sm:h-12" />
          <div className="skel mt-4 h-4 w-48" />
          <div className="skel mt-6 h-10 w-32" />
          <div className="skel mt-5 h-4 w-full max-w-[520px]" />
          <div className="skel mt-2 h-4 w-5/6 max-w-[460px]" />
          <div className="skel mt-6 h-12 w-full max-w-[420px] !rounded-full max-md:hidden" />
        </div>
      </section>
      {/* phones: the fixed "Add to cart" bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 md:hidden">
        <div className="skel h-12 w-full !rounded-full" />
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 3, appBar = false }: { rows?: number; appBar?: boolean }) {
  return (
    <div className={`container-mz pb-16 md:pt-6 ${appBar ? "" : "pt-3"}`} aria-busy="true">
      {appBar && <PhoneBarSkeleton />}
      <div className={`skel h-9 w-40 md:h-12 md:w-64 ${appBar ? "max-md:hidden" : ""}`} />
      <div className="mt-5 space-y-3">
        {Array.from({ length: rows }, (_, k) => (
          <div key={k} className="card flex items-center gap-4 p-3">
            <div className="skel h-20 w-20 shrink-0" />
            <div className="flex-1 space-y-2"><div className="skel h-4 w-3/5" /><div className="skel h-4 w-1/3" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
