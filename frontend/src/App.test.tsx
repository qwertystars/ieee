import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

const state = vi.hoisted(() => ({
  loading: false,
  isAuthenticated: false,
  user: null as { role: string } | null,
  localDemo: false,
}))

vi.mock('./auth/AuthContext', () => ({ useAuth: () => state }))
vi.mock('./auth/localDemoSession', () => ({ isLocalDemoSession: () => state.localDemo }))
vi.mock('./components/AppLayout', async () => {
  const { Outlet } = await import('react-router-dom')
  return { AppLayout: () => <Outlet /> }
})
vi.mock('./pages/LoginPage', async () => {
  const { useLocation } = await import('react-router-dom')
  return {
    default: function LoginPageMock() {
      const location = useLocation()
      const from = (location.state as { from?: string } | null)?.from ?? 'none'
      return <div>login-from:{from}</div>
    },
  }
})
vi.mock('./pages/DashboardPage', () => ({ default: () => <div>dashboard-page</div> }))

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  state.loading = false
  state.isAuthenticated = false
  state.user = null
  state.localDemo = false
})

describe('authentication entry routing', () => {
  it('renders the login page at /login', async () => {
    renderAt('/login')
    expect(await screen.findByText('login-from:none')).toBeInTheDocument()
  })

  it('sends signed-out dashboard users to login outside the local demo session', async () => {
    renderAt('/dashboard')
    expect(await screen.findByText('login-from:/dashboard')).toBeInTheDocument()
  })

  it('sends signed-out protected-page users to login outside the local demo session', async () => {
    renderAt('/field')
    expect(await screen.findByText('login-from:/field')).toBeInTheDocument()
  })

  it('keeps the dashboard open without a manual login in the documented local demo session', async () => {
    state.localDemo = true
    renderAt('/dashboard')
    expect(await screen.findByText('dashboard-page')).toBeInTheDocument()
  })

  it('renders the dashboard for an authenticated user outside the local demo session', async () => {
    state.isAuthenticated = true
    state.user = { role: 'admin' }
    renderAt('/dashboard')
    expect(await screen.findByText('dashboard-page')).toBeInTheDocument()
  })
})
