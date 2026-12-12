import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type User = { id: string; name: string; email: string; role: 'user' | 'admin' }
type EventItem = { _id: string; eventCode: string; name: string; venue: string; category: string; date: string; price: number; seatsAvailable: number }
type Booking = { _id: string; event: EventItem; tickets: number; totalPrice: number; status: 'confirmed' | 'cancelled'; bookedAt: string }

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [user, setUser] = useState<User | null>(() => JSON.parse(localStorage.getItem('user') || 'null'))
  const [page, setPage] = useState<'events' | 'bookings' | 'auth' | 'admin'>('events')
  const [events, setEvents] = useState<EventItem[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ name: '', venue: '', category: '', minPrice: '', maxPrice: '' })
  const [editing, setEditing] = useState<EventItem | null>(null)
  const [adminOpen, setAdminOpen] = useState(false)

  const request = async (path: string, options: RequestInit = {}) => {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'Request failed')
    return data
  }

  const loadEvents = async () => {
    try { setEvents(await request('/events')); setError('') }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not load events') }
  }

  const loadBookings = async () => {
    try { setBookings(await request('/bookings/me')); setError('') }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not load bookings') }
  }

  useEffect(() => { if (token) void loadEvents() }, [token])
  useEffect(() => { if (page === 'bookings' && token) void loadBookings() }, [page, token])

  const authenticate = async (event: FormEvent<HTMLFormElement>, mode: 'login' | 'register') => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = mode === 'login'
      ? { email: form.get('email'), password: form.get('password') }
      : { name: form.get('name'), email: form.get('email'), password: form.get('password') }
    try {
      const data = await request(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(body) })
      if (mode === 'register') {
        setNotice('Account created. Please log in.')
      } else {
        setToken(data.token); setUser(data.user)
        localStorage.setItem('token', data.token); localStorage.setItem('user', JSON.stringify(data.user))
        setPage('events'); setNotice(`Welcome, ${data.user.name}`)
      }
      setError('')
    } catch (err) { setError(err instanceof Error ? err.message : 'Authentication failed') }
  }

  const logout = () => {
    setToken(''); setUser(null); localStorage.removeItem('token'); localStorage.removeItem('user'); setPage('events')
  }

  const searchEvents = async (event: FormEvent) => {
    event.preventDefault()
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value) })
    try { setEvents(await request(`/events/search?${params}`)); setError('') }
    catch (err) { setError(err instanceof Error ? err.message : 'Search failed') }
  }

  const bookEvent = async (event: EventItem, tickets: number) => {
    try {
      await request(`/events/${event._id}/book`, { method: 'POST', body: JSON.stringify({ tickets }) })
      setNotice(`Booked ${tickets} ticket(s) for ${event.name}`)
      await loadEvents()
    } catch (err) { setError(err instanceof Error ? err.message : 'Booking failed') }
  }

  const cancelBooking = async (id: string) => {
    try {
      await request(`/bookings/${id}/cancel`, { method: 'POST' })
      setNotice('Booking cancelled')
      await loadBookings(); await loadEvents()
    } catch (err) { setError(err instanceof Error ? err.message : 'Cancellation failed') }
  }

  const saveEvent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = {
      eventCode: form.get('eventCode'), name: form.get('name'), venue: form.get('venue'),
      category: form.get('category'), date: form.get('date'), price: Number(form.get('price')),
      seatsAvailable: Number(form.get('seatsAvailable')),
    }
    try {
      await request(editing ? `/events/${editing._id}` : '/events', {
        method: editing ? 'PUT' : 'POST', body: JSON.stringify(body),
      })
      setNotice(editing ? 'Event updated' : 'Event created')
      setEditing(null); setAdminOpen(false); await loadEvents()
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save event') }
  }

  const deleteEvent = async (event: EventItem) => {
    if (!window.confirm(`Delete ${event.name}?`)) return
    try { await request(`/events/${event._id}`, { method: 'DELETE' }); setNotice('Event deleted'); await loadEvents() }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not delete event') }
  }

  const addSeats = async (event: EventItem) => {
    const value = window.prompt('Number of seats to add', '50')
    if (!value) return
    const seats = Number(value)
    if (!Number.isInteger(seats) || seats < 1) return setError('Seats must be a positive whole number')
    try { await request(`/events/${event._id}/add-seats`, { method: 'POST', body: JSON.stringify({ seats }) }); setNotice('Seats added'); await loadEvents() }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not add seats') }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setPage('events')}>Seat<span>ly</span></button>
        <nav>
          {token && <button className={page === 'events' ? 'active' : ''} onClick={() => setPage('events')}>Events</button>}
          {token && <button className={page === 'bookings' ? 'active' : ''} onClick={() => setPage('bookings')}>My bookings</button>}
          {user?.role === 'admin' && <button className={page === 'admin' ? 'active' : ''} onClick={() => setPage('admin')}>Admin</button>}
        </nav>
        {user ? <div className="user-menu"><span>{user.name}</span><button onClick={logout}>Log out</button></div> : <button className="primary" onClick={() => setPage('auth')}>Sign in</button>}
      </header>
      {(notice || error) && <div className="alerts">{notice && <div className="notice">{notice}<button onClick={() => setNotice('')}>×</button></div>} {error && <div className="alert">{error}<button onClick={() => setError('')}>×</button></div>}</div>}

      {!token && page !== 'auth' && <main className="hero-section"><div><p className="eyebrow">LIVE EXPERIENCES</p><h1>Find your next unforgettable event.</h1><p>Sign in to explore upcoming concerts, conferences, sports, and theatre.</p><button className="primary large" onClick={() => setPage('auth')}>Explore events</button></div></main>}

      {page === 'auth' && (
        <main className="auth-grid">
          <section><p className="eyebrow">WELCOME BACK</p><h1>Log in to Seatly</h1><form onSubmit={(event) => authenticate(event, 'login')}><label>Email<input name="email" type="email" required /></label><label>Password<input name="password" type="password" required /></label><button className="primary">Log in</button></form></section>
          <section><p className="eyebrow">NEW HERE</p><h1>Create account</h1><form onSubmit={(event) => authenticate(event, 'register')}><label>Name<input name="name" required /></label><label>Email<input name="email" type="email" required /></label><label>Password<input name="password" type="password" minLength={8} required /></label><button className="secondary">Create account</button></form></section>
        </main>
      )}

      {token && page === 'events' && (
        <main>
          <div className="page-heading"><div><p className="eyebrow">DISCOVER</p><h1>Upcoming events</h1></div></div>
          <form className="filters" onSubmit={searchEvents}>
            <input aria-label="Event name" placeholder="Event name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
            <input aria-label="Venue" placeholder="Venue" value={filters.venue} onChange={(e) => setFilters({ ...filters, venue: e.target.value })} />
            <select aria-label="Category" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}><option value="">All categories</option><option>concert</option><option>conference</option><option>sports</option><option>theatre</option></select>
            <input aria-label="Minimum price" type="number" min="0" placeholder="Min price" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
            <input aria-label="Maximum price" type="number" min="0" placeholder="Max price" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
            <button className="secondary">Search</button><button type="button" className="text-button" onClick={() => { setFilters({ name: '', venue: '', category: '', minPrice: '', maxPrice: '' }); void loadEvents() }}>Clear</button>
          </form>
          <section className="event-grid">{events.map((event) => (
            <article className="event-card" key={event._id}>
              <div className={`event-art ${event.category}`}><span>{event.category}</span></div>
              <div className="event-content"><p className="event-code">{event.eventCode}</p><h2>{event.name}</h2><p>{event.venue}</p><p>{new Date(event.date).toLocaleString()}</p><div className="event-meta"><strong>₹{event.price}</strong><span>{event.seatsAvailable} seats left</span></div>
                {user?.role === 'admin' ? <div className="admin-actions"><button onClick={() => { setEditing(event); setAdminOpen(true) }}>Edit</button><button onClick={() => addSeats(event)}>Add seats</button><button className="danger" onClick={() => deleteEvent(event)}>Delete</button></div> :
                  <BookingControl event={event} onBook={bookEvent} />}
              </div>
            </article>
          ))}</section>
        </main>
      )}

      {token && page === 'bookings' && <main><div className="page-heading"><div><p className="eyebrow">YOUR TRIPS</p><h1>My bookings</h1></div></div><section className="booking-list">{bookings.map((booking) => (
        <article className="booking-row" key={booking._id}><div><p className="event-code">{booking.event?.eventCode || 'Event'}</p><h2>{booking.event?.name || 'Unavailable event'}</h2><p>{booking.event?.date ? new Date(booking.event.date).toLocaleString() : ''}</p></div><div className="booking-info"><span>{booking.tickets} ticket(s)</span><strong>₹{booking.totalPrice}</strong><span className={`status ${booking.status}`}>{booking.status}</span></div>{booking.status === 'confirmed' && <button className="danger" onClick={() => cancelBooking(booking._id)}>Cancel</button>}</article>
      ))}{bookings.length === 0 && <div className="empty">No bookings yet.</div>}</section></main>}

      {token && user?.role === 'admin' && page === 'admin' && <main><div className="page-heading"><div><p className="eyebrow">MANAGEMENT</p><h1>Event administration</h1></div><button className="primary" onClick={() => { setEditing(null); setAdminOpen(true) }}>Add event</button></div><section className="admin-table">{events.map((event) => <article key={event._id}><div><strong>{event.name}</strong><span>{event.eventCode} · {event.seatsAvailable} seats</span></div><div><button onClick={() => { setEditing(event); setAdminOpen(true) }}>Edit</button><button onClick={() => addSeats(event)}>Add seats</button><button className="danger" onClick={() => deleteEvent(event)}>Delete</button></div></article>)}</section></main>}

      {adminOpen && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAdminOpen(false) }}><form className="modal" onSubmit={saveEvent}><h2>{editing ? 'Edit event' : 'Add event'}</h2><div className="form-grid"><label>Event code<input name="eventCode" defaultValue={editing?.eventCode || ''} required /></label><label>Name<input name="name" defaultValue={editing?.name || ''} required /></label><label>Venue<input name="venue" defaultValue={editing?.venue || ''} required /></label><label>Category<select name="category" defaultValue={editing?.category || 'concert'}><option>concert</option><option>conference</option><option>sports</option><option>theatre</option></select></label><label>Date and time<input name="date" type="datetime-local" defaultValue={editing ? new Date(editing.date).toISOString().slice(0, 16) : ''} required /></label><label>Price<input name="price" type="number" min="0" step="0.01" defaultValue={editing?.price || 0} required /></label><label>Seats<input name="seatsAvailable" type="number" min="0" defaultValue={editing?.seatsAvailable || 0} required /></label></div><div className="modal-actions"><button type="button" className="text-button" onClick={() => setAdminOpen(false)}>Cancel</button><button className="primary">{editing ? 'Save changes' : 'Create event'}</button></div></form></div>}
    </div>
  )
}

function BookingControl({ event, onBook }: { event: EventItem; onBook: (event: EventItem, tickets: number) => Promise<void> }) {
  const [tickets, setTickets] = useState(1)
  const unavailable = event.seatsAvailable === 0 || new Date(event.date) <= new Date()
  return <div className="booking-control"><input aria-label={`Tickets for ${event.name}`} type="number" min="1" max={event.seatsAvailable} value={tickets} disabled={unavailable} onChange={(e) => setTickets(Number(e.target.value))} /><button className="primary" disabled={unavailable} onClick={() => onBook(event, tickets)}>{unavailable ? 'Unavailable' : 'Book'}</button></div>
}

export default App
