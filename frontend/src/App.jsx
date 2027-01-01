import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import TicketsPage from './pages/TicketsPage'
import TicketDetailPage from './pages/TicketDetailPage'
import CreateTicketPage from './pages/CreateTicketPage'

const SESSION_KEY = 'vetboss_user'

function readStoredUser() {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY)
    if (!stored) return null
    const user = JSON.parse(stored)
    if (user && user.first_name && user.last_name && user.role && user.id) {
      return user
    }
    sessionStorage.removeItem(SESSION_KEY)
    return null
  } catch (error) {
    sessionStorage.removeItem(SESSION_KEY)
    return null
  }
}

function readHash() {
  const hash = window.location.hash.replace(/^#/, '')
  if (!hash || hash === 'login') return { view: 'login', ticketId: null }
  if (hash === 'dashboard') return { view: 'dashboard', ticketId: null }
  if (hash === 'tickets') return { view: 'tickets', ticketId: null }
  if (hash === 'create-ticket') return { view: 'create-ticket', ticketId: null }
  if (hash.indexOf('ticket-detail/') === 0) {
    const ticketId = Number(hash.slice('ticket-detail/'.length))
    if (ticketId) return { view: 'ticket-detail', ticketId: ticketId }
  }
  return { view: 'dashboard', ticketId: null }
}

function hashForView(view, ticketId) {
  if (view === 'ticket-detail' && ticketId) return '#ticket-detail/' + ticketId
  if (view === 'login') return '#login'
  return '#' + view
}

export default function App() {
  const storedUser = readStoredUser()
  const initialRoute = readHash()

  const [currentUser, setCurrentUser] = useState(storedUser)
  const [currentView, setCurrentView] = useState(
    storedUser ? (initialRoute.view === 'login' ? 'dashboard' : initialRoute.view) : 'login'
  )
  const [selectedTicketId, setSelectedTicketId] = useState(initialRoute.ticketId)

  function saveUser(user) {
    setCurrentUser(user)
    if (user) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(user))
    } else {
      sessionStorage.removeItem(SESSION_KEY)
    }
  }

  function handleLogout() {
    saveUser(null)
    setSelectedTicketId(null)
    setCurrentView('login')
  }

  useEffect(() => {
    function onHashChange() {
      const next = readHash()
      if (!currentUser) {
        setCurrentView('login')
        return
      }
      if (next.view === 'login') {
        setCurrentView('dashboard')
        return
      }
      setCurrentView(next.view)
      if (next.ticketId) setSelectedTicketId(next.ticketId)
    }

    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [currentUser])

  useEffect(() => {
    const nextHash = currentUser
      ? hashForView(currentView === 'login' ? 'dashboard' : currentView, selectedTicketId)
      : '#login'
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
    }
  }, [currentView, selectedTicketId, currentUser])

  return (
    <div className="min-h-screen bg-gray-100">
      {currentView !== 'login' && currentUser && (
        <Navbar
          currentUser={currentUser}
          setCurrentView={setCurrentView}
          onLogout={handleLogout}
        />
      )}

      {(currentView === 'login' || !currentUser) && (
        <LoginPage
          setCurrentView={setCurrentView}
          setCurrentUser={saveUser}
        />
      )}

      {currentUser && currentView === 'dashboard' && (
        <DashboardPage
          currentUser={currentUser}
          setCurrentView={setCurrentView}
        />
      )}

      {currentUser && currentView === 'tickets' && (
        <TicketsPage
          setCurrentView={setCurrentView}
          setSelectedTicketId={setSelectedTicketId}
        />
      )}

      {currentUser && currentView === 'ticket-detail' && (
        <TicketDetailPage
          selectedTicketId={selectedTicketId}
          currentUser={currentUser}
          setCurrentView={setCurrentView}
        />
      )}

      {currentUser && currentView === 'create-ticket' && (
        <CreateTicketPage
          currentUser={currentUser}
          setCurrentView={setCurrentView}
          setSelectedTicketId={setSelectedTicketId}
        />
      )}
    </div>
  )
}
