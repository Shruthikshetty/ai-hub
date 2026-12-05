import { Button } from '@renderer/components/ui/button'
import { X } from 'lucide-react'
import { ComponentProps } from 'react'

type XButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children'>

/**
 * Reusable ghost icon button with an X icon for clearing or resetting field values.
 */
function XButton({ type = 'button', ...props }: XButtonProps) {
  return (
    <Button type={type} variant="ghost" size="icon" {...props}>
      <X className="size-4" />
    </Button>
  )
}

export default XButton
