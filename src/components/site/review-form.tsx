"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const schema = z.object({
  rating: z.number().min(1, "Choose a rating").max(5),
  title: z.string().trim().min(3, "Add a short title").max(80),
  body: z.string().trim().min(10, "Tell others a little more (10+ characters)").max(1000),
});
type Values = z.infer<typeof schema>;

export function ReviewForm({ productId, onDone }: { productId: string; onDone?: () => void }) {
  const { user, repo } = useApp();
  const [hover, setHover] = useState(0);
  const { register, handleSubmit, setValue, watch, formState, reset } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { rating: 0, title: "", body: "" },
  });
  const rating = watch("rating");

  async function onSubmit(v: Values) {
    if (!user) return;
    try {
      await repo.addReview(user.id, user.fullName.split(" ")[0] + " " + (user.fullName.split(" ")[1]?.[0] ?? "") + ".", { productId, ...v });
      toast.success("Thank you. Your review is live.");
      reset();
      onDone?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't post your review");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-[4px] border border-line bg-white p-5" noValidate>
      <p className="font-medium">Write a review</p>
      <div>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              type="button"
              key={i}
              role="radio"
              aria-checked={rating === i}
              aria-label={`${i} star${i > 1 ? "s" : ""}`}
              onMouseEnter={() => setHover(i)}
              onClick={() => setValue("rating", i, { shouldValidate: true })}
            >
              <Star className={cn("h-7 w-7", (hover || rating) >= i ? "fill-gold text-gold" : "text-line")} />
            </button>
          ))}
        </div>
        {formState.errors.rating && <p className="mt-1 text-xs text-terracotta">{formState.errors.rating.message}</p>}
      </div>
      <Field label="Title" htmlFor="rv-title" error={formState.errors.title?.message}>
        <Input id="rv-title" {...register("title")} aria-invalid={!!formState.errors.title} placeholder="Even prettier in person" />
      </Field>
      <Field label="Your review" htmlFor="rv-body" error={formState.errors.body?.message}>
        <Textarea id="rv-body" {...register("body")} aria-invalid={!!formState.errors.body} placeholder="How does it look and feel? How was the packaging?" />
      </Field>
      <Button type="submit" loading={formState.isSubmitting}>Post review</Button>
    </form>
  );
}
