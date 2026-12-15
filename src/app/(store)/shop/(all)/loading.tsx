import { GridSkeleton } from "@/components/store/Skeletons";

// /shop only (it sits in the (all) group); categories have their own, under their layout
export default function Loading() {
  return <GridSkeleton appBar />;
}
