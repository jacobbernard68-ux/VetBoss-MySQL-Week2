import { useState, useEffect } from 'react'
import { BASE_URL, readJson } from '../api/config'
import LoadingSpinner from '../components/LoadingSpinner'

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

export default function DashboardPage({ currentUser, setCurrentView }) {
  const [tickets, setTickets] = useState([])
  const [logs, setLogs] = useState([])
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [logsLoading, setLogsLoading] = useState(true)
  const [ticketsError, setTicketsError] = useState('')
  const [logsError, setLogsError] = useState('')

  useEffect(() => {
    let ignore = false

    async function fetchTickets() {
      setTicketsLoading(true)
      setTicketsError('')
      try {
        const response = await fetch(BASE_URL + '/tickets')
        if (!response.ok) throw new Error('Failed to fetch tickets.')
        const data = await readJson(response)
        if (!ignore) setTickets(Array.isArray(data) ? data : [])
      } catch (err) {
        if (!ignore) setTicketsError(err.message || 'Failed to load dashboard data.')
      } finally {
        if (!ignore) setTicketsLoading(false)
      }
    }

    async function fetchLogs() {
      setLogsLoading(true)
      setLogsError('')
      try {
        const response = await fetch(BASE_URL + '/activity-logs')
        if (!response.ok) throw new Error('Failed to fetch activity logs.')
        const data = await readJson(response)
        if (!ignore) setLogs(Array.isArray(data) ? data : [])
      } catch (err) {
        if (!ignore) setLogsError(err.message || 'Failed to load dashboard data.')
      } finally {
        if (!ignore) setLogsLoading(false)
      }
    }

    fetchTickets()
    fetchLogs()

    return () => {
      ignore = true
    }
  }, [])

  const totalTickets = tickets.length
  const openCount = tickets.filter((t) => t.status === 'open').length
  const inProgressCount = tickets.filter((t) => t.status === 'in_progress').length
  const resolvedCount = tickets.filter((t) => t.status === 'resolved').length
  const closedCount = tickets.filter((t) => t.status === 'closed').length

  const recentLogs = [...logs]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 5)

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Welcome Card */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome back, {currentUser?.first_name}!
        </h1>
        <div className="mt-1">
          <span
            className={`text-xs px-2 py-1 rounded ${
              currentUser?.role === 'it_staff'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-600 text-white'
            }`}
          >
            {currentUser?.role === 'it_staff' ? 'IT Staff' : 'Employee'}
          </span>
        </div>
        <p className="text-slate-500 text-sm mt-1">
          You are logged into the VetBoss Helpdesk.
        </p>
        <div className="flex flex-wrap gap-3 mt-4">
          <button
            type="button"
            onClick={() => setCurrentView('create-ticket')}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 text-sm"
          >
            Submit New Ticket
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('tickets')}
            className="border border-gray-300 px-4 py-2 rounded hover:bg-gray-50 text-sm"
          >
            View All Tickets
          </button>
        </div>
      </div>

      {/* Stats Row */}
      {ticketsLoading ? (
        <LoadingSpinner />
      ) : ticketsError ? (
        <p className="text-red-600 text-sm mb-6">{ticketsError}</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-slate-800">{totalTickets}</p>
            <p className="text-sm text-slate-500 mt-1">Total Tickets</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-blue-600">{openCount}</p>
            <p className="text-sm text-slate-500 mt-1">Open</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-yellow-600">{inProgressCount}</p>
            <p className="text-sm text-slate-500 mt-1">In Progress</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-green-600">{resolvedCount}</p>
            <p className="text-sm text-slate-500 mt-1">Resolved</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-gray-600">{closedCount}</p>
            <p className="text-sm text-slate-500 mt-1">Closed</p>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center mb-4">
          <h2 className="font-semibold text-slate-800">Recent Activity</h2>
          <span className="text-xs text-slate-400 italic ml-2">
            📦 Powered by MongoDB
          </span>
        </div>

        {logsLoading ? (
          <LoadingSpinner />
        ) : logsError ? (
          <p className="text-red-600 text-sm">{logsError}</p>
        ) : recentLogs.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">
            No activity yet.
          </p>
        ) : (
          <ul>
            {recentLogs.map((log, index) => (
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
    </div>
  )
}
