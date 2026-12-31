import { Grid } from "~/components/Grid"
import { useAppTheme } from "~/useAppTheme"

export const App = () => {
  useAppTheme()

  return (
    <div class="relative isolate grid h-full min-h-screen w-full grid-rows-[auto_1fr] place-items-center gap-2 bg-(--app-background-color,var(--background)) p-4 text-(color:--app-text-color) transition-colors">
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div class="absolute inset-0 bg-cover bg-center bg-no-repeat [background-image:var(--app-background-image,none)] [filter:brightness(var(--wallpaper-dim,1))]" />
      </div>
      <Grid />
    </div>
  )
}
