"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { useApp } from "@/lib/app-provider";
import type { LeadInput } from "@/lib/data/repository";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().regex(/^(\+91)?[\s-]?[6-9]\d{4}[\s-]?\d{5}$/, "Enter a 10-digit mobile number"),
  city: z.string().trim().min(2, "Enter your city"),
  detail: z.string().min(1, "Choose one"),
  message: z.string().trim().max(800).optional(),
});
type Values = z.infer<typeof schema>;

export function LeadForm({
  kind,
  detailLabel,
  options,
  messageLabel,
  submitLabel,
  successTitle,
  successBody,
}: {
  kind: LeadInput["kind"];
  detailLabel: string;
  options: string[];
  messageLabel: string;
  submitLabel: string;
  successTitle: string;
  successBody: string;
}) {
  const { repo, user } = useApp();
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: user?.fullName ?? "", email: user?.email ?? "" },
  });
  const e = formState.errors;

  async function onSubmit(v: Values) {
    try {
      await repo.submitLead({ kind, ...v });
      setDone(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send your details");
    }
  }

  if (done) {
    return (
      <div className="rounded-[4px] border border-line bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-forest" />
        <h3 className="mt-4 font-display text-2xl text-forest">{successTitle}</h3>
        <p className="mt-2 text-sm text-muted">{successBody}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 rounded-[4px] border border-line bg-white p-6 sm:grid-cols-2 sm:p-8">
      <Field label="Full name" htmlFor={`${kind}-name`} error={e.fullName?.message}>
        <Input id={`${kind}-name`} {...register("fullName")} aria-invalid={!!e.fullName} />
      </Field>
      <Field label="Mobile number" htmlFor={`${kind}-phone`} error={e.phone?.message}>
        <Input id={`${kind}-phone`} type="tel" placeholder="98250 12345" {...register("phone")} aria-invalid={!!e.phone} />
      </Field>
      <Field label="Email" htmlFor={`${kind}-email`} error={e.email?.message}>
        <Input id={`${kind}-email`} type="email" {...register("email")} aria-invalid={!!e.email} />
      </Field>
      <Field label="City" htmlFor={`${kind}-city`} error={e.city?.message}>
        <Input id={`${kind}-city`} {...register("city")} aria-invalid={!!e.city} />
      </Field>
      <Field label={detailLabel} htmlFor={`${kind}-detail`} error={e.detail?.message} className="sm:col-span-2">
        <Select id={`${kind}-detail`} {...register("detail")} aria-invalid={!!e.detail} defaultValue="">
          <option value="" disabled>Choose one</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </Select>
      </Field>
      <Field label={messageLabel} htmlFor={`${kind}-msg`} className="sm:col-span-2">
        <Textarea id={`${kind}-msg`} {...register("message")} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" loading={formState.isSubmitting}>{submitLabel}</Button>
      </div>
    </form>
  );
}
