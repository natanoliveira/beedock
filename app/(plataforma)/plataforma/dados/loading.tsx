import { AppSkeleton } from "@/components/atoms/AppSkeleton";

export default function Loading() {
  return (
    <div className="grid max-w-4xl gap-5" aria-busy="true">
      <AppSkeleton className="h-9 w-72" />
      <AppSkeleton className="h-56 rounded-xl" />
      <AppSkeleton className="h-36 rounded-xl" />
    </div>
  );
}
