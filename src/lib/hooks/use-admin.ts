"use client";

import { useData } from "./use-data";

/** Everything the admin overview, pilot tracker and lists need, loaded once per page. */
export function useAdminData() {
  return useData(async (r) => {
    const [makers, freelancers, pods, products, orders, ledger, tasks, kits, categories] = await Promise.all([
      r.listAllMakers(),
      r.listFreelancers(),
      r.listPods(),
      r.listAllProducts(),
      r.listAllOrders(),
      r.listLedger(),
      r.listTasks(),
      r.listStarterKits(),
      r.listCategories(),
    ]);
    return { makers, freelancers, pods, products, orders, ledger, tasks, kits, categories };
  });
}

export type AdminData = NonNullable<ReturnType<typeof useAdminData>["data"]>;
