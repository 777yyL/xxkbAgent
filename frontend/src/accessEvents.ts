// Use fetch so the existing bearer token stays out of URLs and proxy logs.
export async function watchAccess(
  token: string,
  signal: AbortSignal,
  update: (revision: number) => Promise<void>,
) {
  let retry = 500
  while (!signal.aborted) {
    try {
      const response = await fetch('/api/access/events', {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store',
        signal,
      })
      if (response.status === 401) await update(0)
      if (!response.ok || !response.body) throw new Error('事件流不可用')
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
      let pending = ''
      try {
        while (!signal.aborted) {
          const { value, done } = await reader.read()
          if (done) break
          pending += value
          const frames = pending.split('\n\n')
          pending = frames.pop()!
          for (const frame of frames) {
            if (!frame.startsWith('data: ')) continue
            await update(Number(frame.slice(6)) || 0)
            retry = 500
          }
        }
      } finally {
        await reader.cancel()
      }
    } catch {
      // Reconnection starts with the current revision, including missed changes.
    }
    if (signal.aborted) return
    await new Promise((resolve) => setTimeout(resolve, retry))
    retry = Math.min(10000, retry * 2)
  }
}
