import { useState, useEffect } from 'react'
import { BASE_URL, readJson } from '../api/config'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import PriorityBadge from '../components/PriorityBadge'

function formatAction(action) {
  if (!action) return ''
  const text = String(action).replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function formatDateTime(value) {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString()
}

export default function TicketDetailPage({ selectedTicketId, currentUser, setCurrentView }) {
  const [ticket, setTicket] = useState(null)
  const [notes, setNotes] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notesError, setNotesError] = useState('')
  const [logsError, setLogsError] = useState('')

  const [noteText, setNoteText] = useState('')
  const loggedInName = currentUser
    ? `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim()
    : ''
  const [addedBy, setAddedBy] = useState(loggedInName)
  const [submitting, setSubmitting] = useState(false)
  const [noteError, setNoteError] = useState('')
  const [noteSuccess, setNoteSuccess] = useState('')

  useEffect(() => {
    let ignore = false

    async function fetchAll() {
      setLoading(true)
      setError('')
      setNotesError('')
      setLogsError('')
      try {
        const ticketRes = await fetch(
          BASE_URL + '/tickets/' + selectedTicketId + '/details'
        )

        if (ticketRes.status === 404) {
          if (!ignore) {
            setTicket(null)
            setNotes([])
            setLogs([])
            setError('Ticket not found')
          }
          return
        }
        if (!ticketRes.ok) throw new Error('Failed to fetch ticket.')

        const ticketData = await readJson(ticketRes)
        const ticketId = ticketData.ticket_id

        if (!ignore) setTicket(ticketData)

        try {
          const notesRes = await fetch(BASE_URL + '/ticket-notes/' + ticketId)
          if (!notesRes.ok) throw new Error('Failed to fetch notes.')
          const notesData = await readJson(notesRes)
          if (!ignore) setNotes(Array.isArray(notesData) ? notesData : [])
        } catch (notesErr) {
          if (!ignore) {
            setNotes([])
            setNotesError(notesErr.message || 'Failed to fetch notes.')
          }
        }

        try {
          const logsRes = await fetch(BASE_URL + '/activity-logs')
          if (!logsRes.ok) throw new Error('Failed to fetch activity logs.')
          const logsData = await readJson(logsRes)
          const logsList = Array.isArray(logsData) ? logsData : []
          const filtered = logsList.filter(
            (log) => Number(log.ticket_id) === Number(ticketId)
          )
          if (!ignore) setLogs(filtered)
        } catch (logsErr) {
          if (!ignore) {
            setLogs([])
            setLogsError(logsErr.message || 'Failed to fetch activity logs.')
          }
        }
      } catch (err) {
        if (!ignore) setError(err.message || 'Failed to load ticket details.')
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    if (selectedTicketId) {
      fetchAll()
    } else {
      setLoading(false)
    }

    return () => {
      ignore = true
    }
  }, [selectedTicketId])

  useEffect(() => {
    if (!noteSuccess) return
    const timer = setTimeout(() => setNoteSuccess(''), 3000)
    return () => clearTimeout(timer)
  }, [noteSuccess])

  async function fetchNotes() {
    try {
      const ticketId = ticket?.ticket_id || selectedTicketId
      const response = await fetch(BASE_URL + '/ticket-notes/' + ticketId)
      if (!response.ok) throw new Error('Failed to fetch notes.')
      const data = await readJson(response)
      setNotes(Array.isArray(data) ? data : [])
      setNotesError('')
    } catch (err) {
      setNoteError('Failed to refresh notes.')
    }
  }

  async function handleAddNote(e) {
    e.preventDefault()
    if (!noteText.trim() || !addedBy.trim()) {
      setNoteError('Note and added by are required.')
      return
    }

    setSubmitting(true)
    setNoteError('')
    setNoteSuccess('')

    try {
      const response = await fetch(BASE_URL + '/ticket-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticket_id: ticket?.ticket_id || selectedTicketId,
          note: noteText,
          added_by: addedBy,
        }),
      })

      const data = await readJson(response)

      if (!response.ok) {
        setNoteError(data.error || 'Failed to add note.')
        return
      }

      await fetchNotes()
      setNoteText('')
      setNoteSuccess('Note added successfully!')
    } catch (err) {
      setNoteError(err.message || 'Failed to add note.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        type="button"
        onClick={() => setCurrentView('tickets')}
        className="text-blue-600 hover:underline text-sm cursor-pointer mb-6 block"
      >
        ← Back to All Tickets
      </button>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <p className="text-red-600 text-sm">{error}</p>
      ) : !ticket ? (
        <p className="text-red-600 text-sm">Ticket not found</p>
      ) : (
        <>
          {/* SECTION 1 — Ticket Information */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
            <div className="flex flex-wrap justify-between items-start gap-2 mb-4">
              <div>
                <h1 className="text-xl font-bold text-slate-800">{ticket.title}</h1>
                <p className="text-sm text-slate-400 mt-1">Ticket #{ticket.ticket_id}</p>
              </div>
              <div className="flex gap-2">
                <StatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
              </div>
            </div>

            <p className="text-xs text-slate-400 italic mb-4">
              🗄️ Ticket data stored in MySQL
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  Description
                </p>
                <p className="text-sm text-slate-700 font-medium mt-1">
                  {ticket.description}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  Department
                </p>
                <p className="text-sm text-slate-700 font-medium mt-1">
                  {ticket.department || 'No department'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  Submitted By
                </p>
                <p className="text-sm text-slate-700 font-medium mt-1">
                  {ticket.submitted_by || 'Unknown'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  Assigned To
                </p>
                <p className="text-sm text-slate-700 font-medium mt-1">
                  {ticket.assigned_to || 'Unassigned'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  Created
                </p>
                <p className="text-sm text-slate-700 font-medium mt-1">
                  {formatDateTime(ticket.created_at)}
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 2 — Technician Notes */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
            <div className="flex items-center mb-4">
              <h2 className="font-semibold text-slate-800">Technician Notes</h2>
              <span className="text-xs text-slate-400 italic ml-2">
                📦 Notes stored in MongoDB
              </span>
            </div>

            {notesError ? (
              <p className="text-red-600 text-sm py-4">{notesError}</p>
            ) : notes.length === 0 ? (
              <p className="text-slate-400 text-sm py-4">No notes added yet.</p>
            ) : (
              <div>
                {notes.map((note, index) => (
                  <div
                    key={note._id || index}
                    className="bg-gray-50 rounded p-3 mb-3"
                  >
                    <p className="text-sm text-slate-700">{note.note}</p>
                    <p className="text-xs text-slate-400 mt-2">
                      Added by {note.added_by} ·{' '}
                      {formatDateTime(note.created_at || note.timestamp)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Add Note Form */}
            <div className="border-t border-gray-100 pt-4 mt-4">
              <p className="text-sm font-medium text-slate-700 mb-2">Add a Note</p>
              <form onSubmit={handleAddNote}>
                <label htmlFor="note-text" className="sr-only">Note</label>
                <textarea
                  id="note-text"
                  rows={3}
                  placeholder="Type your technician note here..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="w-full border border-gray-300 rounded p-2 text-sm focus:outline-none focus:border-blue-500"
                />
                <div className="mt-2">
                  <label htmlFor="note-added-by" className="text-xs text-slate-500">Added by</label>
                  <input
                    id="note-added-by"
                    type="text"
                    value={addedBy}
                    onChange={(e) => setAddedBy(e.target.value)}
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 mt-1"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-3 bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Adding...' : 'Add Note'}
                </button>
                {noteSuccess && (
                  <p className="text-green-600 text-sm mt-2">{noteSuccess}</p>
                )}
                {noteError && (
                  <p className="text-red-600 text-sm mt-2">{noteError}</p>
                )}
              </form>
            </div>
          </div>

          {/* SECTION 3 — Activity Log */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center mb-4">
              <h2 className="font-semibold text-slate-800">Activity Log</h2>
              <span className="text-xs text-slate-400 italic ml-2">
                📦 Activity data stored in MongoDB
              </span>
            </div>

            {logsError ? (
              <p className="text-red-600 text-sm py-4">{logsError}</p>
            ) : logs.length === 0 ? (
              <p className="text-slate-400 text-sm py-4">
                No activity recorded for this ticket.
              </p>
            ) : (
              <ul>
                {logs.map((log, index) => (
                  <li
                    key={log._id || index}
                    className="border-b border-gray-100 py-3 last:border-0"
                  >
                    <p className="text-sm font-medium text-slate-700">
                      {formatAction(log.action)}
                    </p>
                    {log.details && (
                      <p className="text-xs text-slate-500 mt-0.5">{log.details}</p>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">
                      {formatDateTime(log.timestamp)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
