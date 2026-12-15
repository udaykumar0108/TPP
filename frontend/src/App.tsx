

import { useState } from 'react'

import AcademicProjects from './pages/AcademicProjects'
import TrainingManagement from './pages/TrainingManagement'
import CareerGuidance from './pages/CareerGuidance'
import OverseasEducation from './pages/OverseasEducation'

type ActiveModule = 'projects' | 'training' | 'career' | 'overseas'

function App() {
  const [activeModule, setActiveModule] =
    useState<ActiveModule>('projects')

  const menuItems = [
    { id: 'projects', label: 'Academic Projects', icon: '💻' },
    { id: 'training', label: 'Training Management', icon: '📚' },
    { id: 'career', label: 'Career Guidance', icon: '🎯' },
    { id: 'overseas', label: 'Overseas Education', icon: '🌍' },
  ] as const

  return (
    <div className="min-h-screen flex bg-slate-100">

      {/* Left Sidebar */}
      <aside className="w-64 min-h-screen bg-blue-950 text-white shadow-lg flex flex-col shrink-0">

        {/* Logo / Title */}
        <div className="px-6 py-7 border-b border-blue-900">
          <h1 className="text-2xl font-bold tracking-wide">
            TPP
          </h1>
          <p className="text-sm text-blue-200 mt-1">
            Training & Placement Portal
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveModule(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all ${
                activeModule === item.id
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-blue-100 hover:bg-blue-900 hover:text-white'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="px-5 py-5 border-t border-blue-900 text-xs text-blue-300">
          © 2026 TPP Platform
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-x-hidden">
        {activeModule === 'projects' && <AcademicProjects />}
        {activeModule === 'training' && <TrainingManagement />}
        {activeModule === 'career' && <CareerGuidance />}
        {activeModule === 'overseas' && <OverseasEducation />}
      </main>

    </div>
  )
}

export default App
