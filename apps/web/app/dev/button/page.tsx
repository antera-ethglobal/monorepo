import { Button } from "@repo/ui/button";

export default function ButtonPage() {
  return (
    <div className="flex items-center gap-2">
      <Button>Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button size="sm">Small</Button>
      <Button disabled>Disabled</Button>
    </div>
  );
}
