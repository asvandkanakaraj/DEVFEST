import { Browse } from "@/components/ui/Browse";

export default function NotFound() {
  return (
    <main className="lost ink">
      <h1 className="display">Nothing here</h1>
      <p className="copy">This page does not exist, or it has moved.</p>
      <Browse />
    </main>
  );
}
