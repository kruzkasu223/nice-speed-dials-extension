import { Grid } from "~/components/Grid"
import { useAppTheme } from "~/useAppTheme"

export const App = () => {
  useAppTheme()

  return (
    <div class="relative grid h-full min-h-screen w-full grid-rows-[auto_1fr] place-items-center gap-2 p-4 text-(color:--app-text-color)">
      <Grid />
    </div>
  )
}
