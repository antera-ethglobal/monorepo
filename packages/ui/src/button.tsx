import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./cn";

const buttonVariants = cva("rounded-md text-sm data-disabled:opacity-50", {
  variants: {
    variant: {
      primary: "bg-black text-white hover:bg-neutral-800",
      secondary: "border border-neutral-300 bg-white text-black hover:bg-neutral-100",
    },
    size: {
      sm: "px-3 py-1",
      md: "px-4 py-2",
    },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

type ButtonProps = Omit<BaseButton.Props, "className"> &
  VariantProps<typeof buttonVariants> & { className?: string };

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <BaseButton className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
