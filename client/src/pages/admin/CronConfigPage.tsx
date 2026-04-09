import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Clock, Plus, Edit2, Trash2, Play, AlertCircle } from 'lucide-react'
import { fetchCronTriggers, type CronTrigger } from '../../lib/dummy-data'
import { formatDateTime } from '../../lib/utils'

export default function CronConfigPage() {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)

  const { data: triggers, isLoading } = useQuery({
    queryKey: ['/api/admin/cron-triggers'],
    queryFn: () => fetchCronTriggers(1), // Tenant 1 for demo
  })

  const [formData, setFormData] = useState({
    triggerTime: '06:00',
    frequency: 'daily' as const,
    dataPeriod: 'last_30_days' as const,
    selectedEndpoints: [] as string[],
  })

  const endpoints = [
    { id: 'queue_performance', label: 'Queue Performance' },
    { id: 'user_productivity', label: 'Agent Performance' },
    { id: 'agent_kpi_productivity', label: 'Productivity Summary' },
    { id: 'conversation_history', label: 'Conversations' },
    { id: 'summary_productivity', label: 'Dispositions' },
    { id: 'queue_performance_interval', label: 'Interval Reports' },
    { id: 'case_summary', label: 'Cases' },
    { id: 'response_times', label: 'Response Times' },
  ]

  function toggleEndpoint(id: string) {
    setFormData(prev => ({
      ...prev,
      selectedEndpoints: prev.selectedEndpoints.includes(id)
        ? prev.selectedEndpoints.filter(e => e !== id)
        : [...prev.selectedEndpoints, id]
    }))
  }

  function handleSave() {
    // Mock save
    setShowForm(false)
    setFormData({
      triggerTime: '06:00',
      frequency: 'daily',
      dataPeriod: 'last_30_days',
      selectedEndpoints: [],
    })
    setEditingId(null)
  }

  if (isLoading) return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-lg" />)}
    </div>
  )

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Cron Configuration</h2>
          <p className="text-slate-500 text-sm">Schedule automatic data synchronization with QContact</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Trigger
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-slate-900 font-semibold">
                {editingId ? 'Edit Cron Trigger' : 'Create Cron Trigger'}
              </h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Trigger Time</label>
                <input
                  type="time"
                  value={formData.triggerTime}
                  onChange={e => setFormData(prev => ({ ...prev, triggerTime: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Frequency</label>
                <select
                  value={formData.frequency}
                  onChange={e => setFormData(prev => ({ ...prev, frequency: e.target.value as any }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="daily">Daily</option>
                  <option value="hourly">Hourly</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data Period</label>
                <select
                  value={formData.dataPeriod}
                  onChange={e => setFormData(prev => ({ ...prev, dataPeriod: e.target.value as any }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="last_7_days">Last 7 Days</option>
                  <option value="last_30_days">Last 30 Days</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Endpoints to Sync</label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {endpoints.map(ep => (
                    <label key={ep.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.selectedEndpoints.includes(ep.id)}
                        onChange={() => toggleEndpoint(ep.id)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600"
                      />
                      <span className="text-sm text-slate-700">{ep.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-200 bg-slate-50 flex gap-3 justify-end sticky bottom-0">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-slate-700 hover:text-slate-900 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {editingId ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Triggers List */}
      {triggers && triggers.length > 0 ? (
        <div className="space-y-3">
          {triggers.map(trigger => (
            <div key={trigger.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <h3 className="text-slate-900 font-semibold">
                      {trigger.triggerTime} {trigger.frequency.charAt(0).toUpperCase() + trigger.frequency.slice(1)}
                    </h3>
                  </div>
                  <p className="text-slate-500 text-sm mt-1">
                    Data period: <span className="font-medium text-slate-700">{trigger.dataPeriod.replace(/_/g, ' ')}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {}}
                    className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                    title="Run now"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingId(trigger.id)}
                    className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {}}
                    className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mb-3">
                <p className="text-xs text-slate-500 font-medium uppercase mb-2">Endpoints Synced</p>
                <div className="flex flex-wrap gap-2">
                  {trigger.selectedEndpoints.map(ep => (
                    <span key={ep} className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                      {ep.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-xs text-slate-500 space-y-1 pt-2 border-t border-slate-100">
                <p>Last run: {trigger.lastRunAt ? formatDateTime(trigger.lastRunAt) : 'Never'}</p>
                {trigger.lastStatus && (
                  <div className="flex items-center gap-1">
                    <span>Last status:</span>
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                      trigger.lastStatus === 'success' ? 'bg-green-100 text-green-700' :
                      trigger.lastStatus === 'partial' ? 'bg-amber-100 text-amber-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {trigger.lastStatus}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 text-center">
          <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-slate-600 font-medium">No cron triggers configured</p>
          <p className="text-slate-500 text-sm mt-1">Create a trigger to start scheduling automatic data syncs</p>
        </div>
      )}
    </div>
  )
}
