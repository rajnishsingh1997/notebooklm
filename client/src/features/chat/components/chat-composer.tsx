import { useState } from 'react'
import { SendIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'

type ChatComposerProps = {
  isAnswering: boolean
  onSubmit: (text: string) => void
}

export function ChatComposer({ isAnswering, onSubmit }: ChatComposerProps) {
  const [text, setText] = useState('')
  const canSend = !isAnswering && text.trim() !== ''

  function submit() {
    if (canSend) {
      onSubmit(text.trim())
      setText('')
    }
  }

  return (
    <form
      className="border-t p-4"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // While composing (for example Hindi or Japanese input), Enter
            // confirms the word and must not send the message.
            if (
              event.key === 'Enter' &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault()
              submit()
            }
          }}
          aria-label="Message"
          placeholder="Ask about your sources…"
          maxLength={8000}
          rows={1}
          className="max-h-40 min-h-10 resize-none"
        />
        <Button type="submit" size="icon-lg" disabled={!canSend}>
          {isAnswering ? <Spinner /> : <SendIcon />}
          <span className="sr-only">Send</span>
        </Button>
      </div>
    </form>
  )
}
