import type { ComponentProps } from "react";

const VARIANT_CLASSES = {
  primary:
    "bg-foreground text-background hover:opacity-80 border-foreground px-5 py-2.5",
  secondary:
    "border-zinc-500 hover:border-foreground hover:bg-zinc-500/10 px-5 py-2.5",
  danger: "border-red-700 bg-red-700 text-white hover:bg-red-800 px-5 py-2.5",
  quiet:
    "border-transparent px-2 py-1 text-zinc-600 underline-offset-4 hover:text-foreground hover:underline dark:text-zinc-400",
};

type ButtonProps = ComponentProps<"button"> & {
  variant: keyof typeof VARIANT_CLASSES;
};

export function Button({ variant, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`cursor-pointer border text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 active:translate-y-px disabled:cursor-wait disabled:opacity-50 ${VARIANT_CLASSES[variant]}`}
      {...props}
    />
  );
}
