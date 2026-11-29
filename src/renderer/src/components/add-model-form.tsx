import { Button } from '@renderer/components/ui/button'
import { ArrowBigLeft } from 'lucide-react'

type AddModelFormProps = {
  onBack: () => void
}

/**
 * Component to add a custom model
 */
function AddModelForm({ onBack }: AddModelFormProps) {
  return (
    <div className="flex flex-col gap-5 p-5">
      {/*  back button */}
      <div className="flex flex-row">
        <Button
          variant="outline"
          onClick={onBack}
          className="sm:min-w-30 active:scale-95 cursor-pointer"
        >
          <ArrowBigLeft /> Back
        </Button>
      </div>
    </div>
  )
}

export default AddModelForm
