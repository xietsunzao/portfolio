import { Pause, Play } from "lucide-react"

interface PlayButtonProps {
  playing: boolean
  onClick: () => void
}

export function PlayButton({ playing, onClick }: PlayButtonProps): React.JSX.Element {
  const Icon = playing ? Pause : Play
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-press inline-flex min-h-8 items-center gap-1.5 rounded-full border border-current px-3 text-xs font-semibold"
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {playing ? "Pause" : "Play"}
    </button>
  )
}
