import { GridSkeleton } from "@/components/store/Skeletons";

// the home page sits in its own (home) group so this placeholder is used for "/" only
export default function Loading() {
  return (
    <>
      <div className="container-mz pt-3 md:pt-6"><div className="skel h-[180px] w-full !rounded-[24px] md:h-[380px]" /></div>
      <GridSkeleton count={4} />
    </>
  );
}
