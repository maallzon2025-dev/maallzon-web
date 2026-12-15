import { ProductSkeleton } from "@/components/store/Skeletons";

// shown the moment a product is tapped (it is prefetched with the link), until the page arrives
export default function Loading() {
  return <ProductSkeleton />;
}
