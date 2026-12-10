import { ProsePage } from "@/components/site/prose-page";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <ProsePage eyebrow="Legal" title="Privacy Policy" updated="28 November 2026">
      <p><strong>Draft for the prototype.</strong> This policy needs legal review before Swakriti launches publicly.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: name, email, and your Google profile name and photo if you sign in with Google.</li>
        <li>Order details: shipping address, phone number and what you bought.</li>
        <li>Maker verification documents, which are stored privately and only visible to the maker and Swakriti admins.</li>
      </ul>
      <h2>How we use it</h2>
      <p>To deliver your orders, pay makers and their pods, prevent fraud, and send updates you&apos;ve asked for. We never sell your data.</p>
      <h2>Your choices</h2>
      <p>You can ask us to export or delete your data at any time by writing to the Swakriti team from the Contact page.</p>
    </ProsePage>
  );
}
