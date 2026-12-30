/** Asks before a new quiz replaces an unfinished one. */
export function ConfirmNew(props: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <>
      <h1 tabIndex={-1}>End your unfinished quiz?</h1>
      <p>Starting a new quiz will end the one you haven't finished.</p>
      <div className="action-bar stack">
        <button className="primary" onClick={props.onConfirm}>
          End it and start new
        </button>
        <button className="secondary" onClick={props.onCancel}>
          Keep it
        </button>
      </div>
    </>
  )
}
