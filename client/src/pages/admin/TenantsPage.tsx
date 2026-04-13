import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth as useClerkAuth } from '@clerk/clerk-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'wouter'
import { Building2, CheckCircle, XCircle, ChevronRight } from 'lucide-react'
import { createAdminClient, fetchAdminClients } from '../../lib/admin-api'
import { formatDateTime } from '../../lib/utils'

const createTenantSchema = z.object({
  tenantName: z.string().trim().min(2, 'Tenant name must be at least 2 characters'),
  tenantSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Tenant slug can only contain lowercase letters, numbers, and hyphens'),
  adminEmail: z.string().trim().email('Enter a valid admin email'),
})

type CreateTenantForm = z.infer<typeof createTenantSchema>

export default function TenantsPage() {
  const { getToken } = useClerkAuth()
  const queryClient = useQueryClient()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateTenantForm>({
    resolver: zodResolver(createTenantSchema),
    defaultValues: {
      tenantName: '',
      tenantSlug: '',
      adminEmail: '',
    },
  })

  const { data: tenants, isLoading, isError, error } = useQuery({
    queryKey: ['admin', 'clients'],
    queryFn: () => fetchAdminClients(getToken),
  })

  const createTenantMutation = useMutation({
    mutationFn: (values: CreateTenantForm) => createAdminClient(getToken, values),
    onSuccess: async () => {
      reset()
      await queryClient.invalidateQueries({ queryKey: ['admin', 'clients'] })
    },
  })

  const activeTenants = tenants?.filter(tenant => !!tenant.adminEmail).length ?? 0
  const inactiveTenants = (tenants?.length ?? 0) - activeTenants

  async function onSubmit(values: CreateTenantForm) {
    await createTenantMutation.mutateAsync(values)
  }

  if (isLoading) return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 bg-slate-200 rounded-xl" />)}
    </div>
  )

  if (isError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
        Failed to load tenants: {(error as Error).message}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-slate-900 font-semibold text-lg">Tenants</h2>
          <p className="text-slate-500 text-sm">Manage client tenants, credentials, and report permissions</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <h3 className="text-slate-900 text-sm font-semibold">Add Tenant</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          <div>
            <input
              {...register('tenantName')}
              placeholder="Tenant name"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            {errors.tenantName && <p className="text-xs text-red-600 mt-1">{errors.tenantName.message}</p>}
          </div>
          <div>
            <input
              {...register('tenantSlug')}
              placeholder="tenant-slug"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            {errors.tenantSlug && <p className="text-xs text-red-600 mt-1">{errors.tenantSlug.message}</p>}
          </div>
          <div>
            <input
              {...register('adminEmail')}
              type="email"
              placeholder="admin@tenant.com"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            {errors.adminEmail && <p className="text-xs text-red-600 mt-1">{errors.adminEmail.message}</p>}
          </div>
        </div>

        {createTenantMutation.isError && (
          <p className="text-sm text-red-600 mt-2">{(createTenantMutation.error as Error).message}</p>
        )}

        <div className="mt-3">
          <button
            type="submit"
            disabled={isSubmitting || createTenantMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {createTenantMutation.isPending ? 'Creating...' : '+ Add Tenant'}
          </button>
        </div>
      </form>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-slate-900">{tenants?.length ?? 0}</p>
          <p className="text-slate-500 text-sm mt-1">Total Tenants</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-green-600">{activeTenants}</p>
          <p className="text-slate-500 text-sm mt-1">Active</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-slate-400">{inactiveTenants}</p>
          <p className="text-slate-500 text-sm mt-1">Inactive</p>
        </div>
      </div>

      {/* Tenant cards */}
      <div className="space-y-3">
        {tenants?.map(tenant => {
          const status = tenant.adminEmail ? 'active' : 'inactive'
          return (
            <div key={tenant.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-5 h-5 text-slate-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-slate-900 font-semibold">{tenant.name}</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                          {status === 'active' ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {status}
                        </span>
                      </div>
                      <p className="text-slate-500 text-sm mt-0.5">{tenant.adminEmail ?? 'No tenant admin email'}</p>
                    </div>
                  </div>
                  <Link href={`/admin/tenants/${tenant.id}`}>
                    <a className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors">
                      Manage <ChevronRight className="w-4 h-4" />
                    </a>
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Slug</p>
                    <p className="text-sm text-slate-700 mt-1">{tenant.slug}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Created</p>
                    <p className="text-sm text-slate-700 mt-1">{formatDateTime(tenant.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Password Reset</p>
                    <p className="text-sm text-slate-700 mt-1">{tenant.mustChangePassword ? 'Required' : 'Not required'}</p>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
