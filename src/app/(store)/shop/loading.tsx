import { GridSkeleton } from "@/components/store/Skeletons";

// /shop and every /shop/<category>: placeholders right after the tap, until the products arrive
export default function Loading() {
  return <GridSkeleton />;
}
