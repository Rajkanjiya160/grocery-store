import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { ListSkeleton } from "@/components/Skeleton";

export default function SuspenseOutlet() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Outlet />
    </Suspense>
  );
}
