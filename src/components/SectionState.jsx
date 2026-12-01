export function SectionState({
  status,
  error,
  onRetry,
  emptyMessage = 'Belum ada anime untuk ditampilkan.',
  loadingMessage = 'Memuat anime…',
}) {
  if (status === 'loading') {
    return (
      <div role="status" className="glass flex items-center gap-3 rounded-glass-lg px-5 py-6">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-[#f28b70]" aria-hidden="true" />
        <p className="text-sm leading-6 text-stone-300">{loadingMessage}</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div role="alert" className="glass flex flex-wrap items-center justify-between gap-4 rounded-glass-lg border-[#ff8a70]/30 px-5 py-6">
        <p className="text-sm text-stone-300">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="glass-chip px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition duration-300 hover:border-[#ff8a70]/60 hover:text-[#ffad98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9b80]/70"
        >
          Coba lagi
        </button>
      </div>
    )
  }

  if (status === 'success' || status === 'idle') {
    return (
      <div role="status" className="glass rounded-glass-lg px-5 py-8">
        <p className="text-sm leading-6 text-stone-300">{emptyMessage}</p>
      </div>
    )
  }

  return null
}
