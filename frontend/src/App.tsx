

import { useEffect, useState } from 'react'
import type { Opportunity } from './pages/OpportunityParticipation'
import OpportunityParticipation from './pages/OpportunityParticipation'
import TPODashboard from './pages/TPODashboard'
import TrainingManagement from './pages/TrainingManagement'
import CareerGuidance from './pages/CareerGuidance'
import AcademicProjects from './pages/AcademicProjects'
import OverseasEducation from './pages/OverseasEducation'
import HRInterviewScheduling from './pages/HRInterviewScheduling'

export type ApplicationStatus = {
  [opportunityId: number]: 'Pending' | 'Approved' | 'Rejected'
}

export type ParticipationStatus = {
  [opportunityId: number]: {
    attendance: 'Not Marked' | 'Present' | 'Absent'
    completion: 'In Progress' | 'Completed'
  }
}

function App() {
  const [activePage, setActivePage] = useState('student')
  const [registered, setRegistered] = useState<number[]>([])
  const [applicationStatuses, setApplicationStatuses] =
    useState<ApplicationStatus>({})
  const [participationStatuses, setParticipationStatuses] =
    useState<ParticipationStatus>({})
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [loading, setLoading] = useState(true)

  // Load opportunities from the backend
  useEffect(() => {
    const loadOpportunities = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/opportunities/')

        if (!response.ok) {
          throw new Error('Unable to load opportunities')
        }

        const data = await response.json()

        const formattedData: Opportunity[] = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          company: item.company,
          location: item.location || 'Not specified',
          type: item.type,
          description: item.description || '',
          deadline: item.deadline,
        }))

        setOpportunities(formattedData)
      } catch (error) {
        console.error('Error loading opportunities:', error)
        alert('Could not connect to the backend. Please check whether FastAPI is running.')
      } finally {
        setLoading(false)
      }
    }

    loadOpportunities()
  }, [])

  const menuItems = [
    { id: 'student', label: 'Student Dashboard', icon: '🏠' },
    { id: 'tpo', label: 'TPO Dashboard', icon: '📊' },
    { id: 'training', label: 'Training Management', icon: '📚' },
    { id: 'career', label: 'Career Guidance', icon: '🎯' },
    { id: 'academic', label: 'Academic Projects', icon: '💻' },
    { id: 'overseas', label: 'Overseas Education', icon: '🌍' },
    { id: 'hr-interviews', label: 'Interview Scheduling', icon: '📅' },
  ]

  return (
    <div className="min-h-screen flex bg-slate-100">
      <aside className="sticky top-0 h-screen w-64 shrink-0 bg-blue-950 text-white flex flex-col shadow-lg">
        <div className="px-6 py-6 border-b border-blue-900">
          <h1 className="text-3xl font-bold tracking-wide">TPP</h1>
          <p className="text-xs text-blue-200 mt-1">
            Training & Placement Platform
          </p>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200 ${
                activePage === item.id
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-blue-100 hover:bg-blue-900 hover:text-white'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="px-6 py-4 border-t border-blue-900">
          <p className="text-xs text-blue-200">© 2026 TPP Platform</p>
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-x-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-600">
            Loading opportunities...
          </div>
        ) : activePage === 'student' ? (
          <OpportunityParticipation
            opportunities={opportunities}
            registered={registered}
            setRegistered={setRegistered}
            applicationStatuses={applicationStatuses}
            participationStatuses={participationStatuses}
          />
        ) : activePage === 'tpo' ? (
          <TPODashboard
            opportunities={opportunities}
            setOpportunities={setOpportunities}
            registered={registered}
            applicationStatuses={applicationStatuses}
            setApplicationStatuses={setApplicationStatuses}
            participationStatuses={participationStatuses}
            setParticipationStatuses={setParticipationStatuses}
          />
        ) : activePage === 'training' ? (
          <TrainingManagement />
        ) : activePage === 'career' ? (
          <CareerGuidance />
        ) : activePage === 'academic' ? (
          <AcademicProjects />
        ) : activePage === 'overseas' ? (
          <OverseasEducation />
        ) : activePage === 'hr-interviews' ? (
          <HRInterviewScheduling />
        ) : (
          <OpportunityParticipation
            opportunities={opportunities}
            registered={registered}
            setRegistered={setRegistered}
            applicationStatuses={applicationStatuses}
            participationStatuses={participationStatuses}
          />
        )}
      </main>
    </div>
  )
}

export default App
