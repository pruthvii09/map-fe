import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-ring",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",

        authOutline:
          "rounded-full border border-border bg-background text-foreground hover:bg-accent",

        authPrimary:
          "rounded-full bg-primary text-primary-foreground hover:bg-primary/90",

        success: "bg-green-500 text-white hover:bg-green-600 rounded-xl",

        danger: "bg-red-500 text-white hover:bg-red-600 rounded-xl",

        secondary: "bg-purple-500 text-white hover:bg-purple-600 rounded-xl",

        ghost: "bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl",
      },
      size: {
        auth: "h-10 px-6 text-sm",
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3",
        lg: "h-12 px-5 py-3 text-base font-semibold",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
