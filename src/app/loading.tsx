import { Container } from "@/components/ui/container";

export default function Loading() {
  return (
    <Container role="status" aria-live="polite">
      <p className="text-muted">Loading…</p>
    </Container>
  );
}
