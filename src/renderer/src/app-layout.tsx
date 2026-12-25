import AppSideTray from './components/app-side-tray'
import { ScreenLoaderProvider } from './components/screen-loader-provider'
import { ThemeProvider } from './components/theme-provider'
import { Toaster } from './components/ui/sonner'
import { TooltipProvider } from './components/ui/tooltip'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { errorToast } from './lib/toast-wrapper'

//create a query client
const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      if (mutation.meta?.silent) return // in case we don't want an error to show
      const message =
        typeof mutation.meta?.errorMessage === 'string' // this is custom error message
          ? mutation.meta.errorMessage
          : error?.message || 'Something went wrong'
      // show an error toast
      errorToast(message)
    }
  })
})

/**
 * @param param0 defines the app layout and all the providers required
 */
const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <ThemeProvider>
      <TooltipProvider>
        <QueryClientProvider client={queryClient}>
          <ScreenLoaderProvider>
            <div className="h-screen w-screen overflow-hidden flex flex-row justify-baseline">
              <AppSideTray />
              <div className="bg-background overflow-auto w-full">{children}</div>
            </div>
          </ScreenLoaderProvider>
          <Toaster position="bottom-right" />
          {/* for debugging */}
          <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
      </TooltipProvider>
    </ThemeProvider>
  )
}

export default AppLayout
