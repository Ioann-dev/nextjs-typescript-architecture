import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder shaped like the table so the layout does not jump when data arrives. */
export function TasksSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      className="border-border divide-border divide-y rounded-lg border"
    >
      <p role="status" className="sr-only">
        Loading tasks
      </p>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 p-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="hidden h-9 w-28 sm:block" />
          <Skeleton className="h-6 w-16" />
        </div>
      ))}
    </div>
  );
}
