import { useNavigate } from 'react-router'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from './ui/dialog'
import { Button } from './ui/button'
import {
  SETTINGS_TABS,
  SETTINGS_TRAY_ITEM,
  WALKTHROUGH_DIALOG_STEPS
} from '@renderer/constants/screen.constants'
import { useEffect, useState } from 'react'
import { useWalkthroughInfoDialog } from '@renderer/state-management/instruction-dialog.store'
import { useFetchProviders } from '@renderer/services/provider'

function WalkthroughInfoDialog() {
  // state to hold the dialog open state
  const [isOpen, setIsOpen] = useState(false)

  // get global info dialog state
  const { isShown, setIsShown } = useWalkthroughInfoDialog()
  const navigate = useNavigate()
  const { data: providers } = useFetchProviders(!isShown)

  // Show the dialog once when no visible provider is enabled
  useEffect(() => {
    // early return
    if (isShown || !providers?.data) return

    const hasEnabledProvider = providers.data.some((provider) => provider.enabled && !provider.hide)

    if (!hasEnabledProvider) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsOpen(true)
    }

    // else set true when user already has providers set
    setIsShown(true)
  }, [isShown, providers, setIsShown])

  // setting tab navigation helper
  const goToSettingsTab = (tabName: string) => {
    setIsOpen(false)
    navigate(SETTINGS_TRAY_ITEM.path, { state: { activeTab: tabName } })
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md gap-5 p-6" crossSize="icon-sm">
        <DialogHeader className="gap-1.5 pr-6">
          <DialogTitle className="text-lg font-semibold">Set up an AI provider</DialogTitle>
          <DialogDescription>
            Chat needs at least one provider with an API key or server URL before it can reply.
          </DialogDescription>
        </DialogHeader>

        <ol className="flex flex-col gap-4">
          {WALKTHROUGH_DIALOG_STEPS.map((step, index) => (
            <li key={step.title} className="flex items-start gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                {index + 1}
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-medium text-foreground">{step.title}</p>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>

        <DialogFooter className="mx-0 mb-0 border-t-0 bg-transparent p-0 sm:justify-end">
          <Button
            variant="outline"
            onClick={() => {
              setIsOpen(false)
              setIsShown(true) // will not show in the current session
            }}
          >
            Skip for now
          </Button>
          <Button onClick={() => goToSettingsTab(SETTINGS_TABS[1].name)}>Open Providers</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default WalkthroughInfoDialog
