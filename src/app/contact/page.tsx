"use client";

import { Mail, MapPin } from "lucide-react";
import { ProsePage } from "@/components/site/prose-page";
import { LeadForm } from "@/components/site/lead-form";

export default function ContactPage() {
  return (
    <ProsePage eyebrow="Contact" title="Talk to Swakriti">
      <p>Makers, students, college partners and corporate gifting buyers: we&apos;d love to hear from you.</p>
      <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-terracotta" /> Vadodara, Gujarat, India</p>
      <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-terracotta" /> Use the form below and we&apos;ll reply within two working days.</p>
      <LeadForm
        kind="contact"
        detailLabel="I'm writing about"
        options={["An order", "Corporate gifting", "College partnership", "Investing", "Press", "Something else"]}
        messageLabel="Your message"
        submitLabel="Send message"
        successTitle="Message sent"
        successBody="Thank you. We'll get back to you within two working days."
      />
    </ProsePage>
  );
}
