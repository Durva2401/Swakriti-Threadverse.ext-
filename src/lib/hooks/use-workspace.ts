"use client";

import { useApp } from "@/lib/app-provider";
import { useData } from "./use-data";

export function useMyMaker() {
  const { user } = useApp();
  return useData((r) => (user ? r.getMyMaker(user.id) : Promise.resolve(null)));
}

export function useMyFreelancer() {
  const { user } = useApp();
  return useData((r) => (user ? r.getMyFreelancer(user.id) : Promise.resolve(null)));
}

/** Pod workspace for a freelancer: their pods, the makers, tasks and the rest of the team. */
export function usePodWorkspace(freelancerId?: string | null) {
  return useData(
    async (r) => {
      if (!freelancerId) return null;
      const [pods, freelancers, makers, categories] = await Promise.all([
        r.listPods({ freelancerId }),
        r.listFreelancers(),
        r.listMakers(),
        r.listCategories(),
      ]);
      const podIds = pods.map((p) => p.id);
      const tasks = await r.listTasks({ podIds });
      return { pods, freelancers, makers, tasks, categories };
    },
    [freelancerId],
  );
}
