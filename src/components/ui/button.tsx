import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 outline-none select-none focus-visible:ring-4 focus-visible:ring-brand/25 active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-fg text-white shadow-soft hover:bg-black",
        outline:
          "border-line-2 bg-white text-fg shadow-soft hover:border-fg/25 hover:bg-paper aria-expanded:bg-paper",
        secondary:
          "bg-brand-soft text-brand-2 hover:bg-[#e3ddff] aria-expanded:bg-[#e3ddff]",
        ghost:
          "bg-transparent text-fg-2 hover:bg-paper-2 hover:text-fg aria-expanded:bg-paper-2",
        destructive:
          "bg-[#fdecef] text-[#b4233c] hover:bg-[#fbdde3] focus-visible:ring-[#d92d4b]/25",
        link: "bg-transparent text-brand-2 underline-offset-4 hover:underline active:not-aria-[haspopup]:scale-100",
      },
      size: {
        default:
          "h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 px-2.5 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-6 text-base has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-10",
        "icon-xs":
          "size-6 in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/**
 * `asChild` is supported as a convenience shim over Base UI's `render` prop:
 * `<Button asChild><Link/></Button>` renders the Link with button styling.
 */
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const asChildEl =
    asChild && React.isValidElement(children)
      ? (children as React.ReactElement)
      : null

  // When rendering as a non-<button> element (e.g. a Link/anchor), tell Base UI
  // so it doesn't warn about missing native button semantics.
  const composed = asChildEl
    ? { render: asChildEl, nativeButton: asChildEl.type === "button" }
    : { children }

  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...composed}
      {...props}
      // A custom `render` element (usually a Link) is not a native <button>.
      {...(props.render && props.nativeButton === undefined ? { nativeButton: false } : {})}
    />
  )
}

export { Button, buttonVariants }
