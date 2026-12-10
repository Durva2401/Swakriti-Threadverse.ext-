"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useApp } from "@/lib/app-provider";
import { useData } from "./use-data";

export function useWishlist() {
  const { user, repo } = useApp();
  const router = useRouter();
  const { data } = useData((r) => (user ? r.getWishlist(user.id) : Promise.resolve([] as string[])), [user?.id]);
  const ids = data ?? [];

  async function toggle(productId: string, name?: string) {
    if (!user) {
      toast("Log in to save to your wishlist", {
        action: { label: "Log in", onClick: () => router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`) },
      });
      return;
    }
    try {
      const added = await repo.toggleWishlist(user.id, productId);
      toast.success(added ? `Saved${name ? ` ${name}` : ""} to your wishlist` : "Removed from your wishlist");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update your wishlist");
    }
  }

  return { ids, has: (id: string) => ids.includes(id), toggle };
}
