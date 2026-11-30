import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 cursor-pointer focus-visible:outline focus-visible:outline-3",
  {
    variants: {
      variant: {
        default:     "clay-btn",
        outline:     "clay-btn clay-btn-surface",
        secondary:   "clay-btn clay-btn-compare",
        ghost:       "clay-btn clay-btn-surface opacity-80 hover:opacity-100",
        destructive: "clay-btn clay-btn-warm",
        link:        "underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 rounded-[999px] text-sm",
        xs:      "h-6 px-2 text-xs rounded-[999px]",
        sm:      "h-7 px-3 text-sm rounded-[999px]",
        lg:      "h-10 px-5 text-base rounded-[999px]",
        icon:    "size-9 rounded-[999px]",
        "icon-xs": "size-6 rounded-[999px]",
        "icon-sm": "size-7 rounded-[999px]",
        "icon-lg": "size-10 rounded-[999px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
