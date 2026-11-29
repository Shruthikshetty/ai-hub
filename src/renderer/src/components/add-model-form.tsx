import { ModelGetSchema } from '@common/db-schemas/model.schema'
import { Button } from '@renderer/components/ui/button'
import { handleStringChange } from '@renderer/lib/form.utils'
import {
  modelFormValidationSchema,
  ModelFormValidationSchemaType
} from '@renderer/schemas/model-validation.schema'
import { useForm } from '@tanstack/react-form'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from './ui/field'
import { Input } from './ui/input'
import { useFetchProviders } from '@renderer/services/provider'
import { useMemo } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Textarea } from './ui/textarea'

type AddModelFormProps = {
  onBack: () => void
  type?: 'ADD' | 'UPDATE'
  model?: ModelGetSchema
}

/**
 * Component to add a custom model
 */
function AddModelForm({ onBack, type = 'ADD' }: AddModelFormProps) {
  // model form
  const form = useForm({
    defaultValues: {
      name: '',
      id: '',
      inputs: [],
      outputs: [],
      description: null,
      providerId: ''
    } as ModelFormValidationSchemaType,
    validators: { onSubmit: modelFormValidationSchema },
    onSubmit: async ({ value }) => {
      console.log('Model form submitted!', value)
    }
  })

  // fetch providers for dropdown menu
  const { data: providersData } = useFetchProviders()

  // get list of applicable providers
  const providers = useMemo(
    () => (providersData?.data ?? []).filter((p) => p.enabled && !p.hide),
    [providersData?.data]
  )

  return (
    <div className="h-full w-full px-[5%] py-4 flex flex-col gap-5">
      {/* header */}
      <div className="flex flex-col items-start gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBack}
          className="-ml-2 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft /> Back
        </Button>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Add custom model</h1>
          <p className="text-sm text-muted-foreground">
            Use this for models missing from the catalog. Or your own custom models.
          </p>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          form.handleSubmit()
        }}
        className="flex flex-col gap-5"
      >
        <FieldGroup>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* display name  */}
            <form.Field name="name">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Display Name</FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        placeholder={'GPT 5 Mini'}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </div>
                    <FieldDescription>
                      Enter the display name for the model. This will be used to identify the model
                      in the UI.
                    </FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
            {/* Model ID */}
            <form.Field name="id">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Model ID</FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        placeholder={'gpt-4o-mini'}
                        disabled={type === 'UPDATE'}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </div>
                    <FieldDescription>
                      Enter the provider specific model ID for this model. This has to be exactly
                      same for the api to work
                    </FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* provider selector */}
            <form.Field name="providerId">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Provider</FieldLabel>

                    <Select
                      value={field.state.value}
                      disabled={type === 'UPDATE'}
                      onValueChange={(value) => field.handleChange(value)}
                    >
                      <SelectTrigger id={field.name} className="min-w-30">
                        <SelectValue placeholder="Select provider" />
                      </SelectTrigger>
                      <SelectContent>
                        {providers.map((provider) => (
                          <SelectItem key={provider.id} value={provider.provider}>
                            {provider.name || provider.provider}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>Select the provider this model belongs to.</FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
            {/* reasoning @will be added later*/}
          </div>
          {/* description text area */}
          <form.Field name="description">
            {(field) => {
              const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                  <Textarea
                    id={field.name}
                    name={field.name}
                    value={field.state.value ?? ''}
                    onBlur={field.handleBlur}
                    placeholder="Optional description of the model..."
                    onChange={(e) => handleStringChange(e, field.handleChange)}
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* input multi select */}
            {/* output multi select */}
          </div>
        </FieldGroup>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={() => form.reset()}
            className="cursor-pointer active:scale-95 sm:min-w-25"
          >
            <Trash2 className="text-destructive size-4" /> reset
          </Button>
          <Button type="submit" className="cursor-pointer active:scale-95 sm:min-w-25">
            {type === 'UPDATE' ? 'Update Model' : 'Add Model'}
          </Button>
        </div>
      </form>
    </div>
  )
}

export default AddModelForm
