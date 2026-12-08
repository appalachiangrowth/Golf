"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/format";

type Variant = "primary" | "dark" | "outline" | "ghost" | "light";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: Variant;
  size?: Size;
  children: React.ReactNode;
}

const variants: Record<Variant, string> = {
  primary: "bg-forest text-white hover:bg-forest-soft",
  dark: "bg-forest text-white hover:bg-forest-soft",
  outline: "border border-line bg-paper text-ink hover:border-ink",
  ghost: "text-ink hover:bg-mist",
  light: "bg-paper text-forest hover:bg-tint",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-11 px-6 text-sm",
  lg: "h-12 px-7 text-[15px]",
};

export default function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      className={cn(
        "group inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[-0.005em] transition-[background-color,color,border-color,box-shadow,transform,translate] duration-300 ease-out hover:-translate-y-px hover:shadow-[0_10px_22px_-12px_rgb(14_124_20/0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
