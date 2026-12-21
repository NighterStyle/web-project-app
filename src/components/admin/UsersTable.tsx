'use client'

import { useState, useTransition } from 'react'
import { updateUserRole } from '@/app/actions/admin'
import { Badge } from '@/components/ui/Badge'
import type { ProfileRole } from '@/types/database'

export interface AdminUserRow {
  id: string
  username: string
  role: ProfileRole
  watchedCount: number
  likedCount: number
  createdAt: string
}

export interface UsersTableProps {
  users: AdminUserRow[]
  currentUserId: string
}

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function UsersTable({ users, currentUserId }: UsersTableProps) {
  const [rows, setRows] = useState<AdminUserRow[]>(users)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleToggleRole(userRow: AdminUserRow) {
    const nextRole: ProfileRole = userRow.role === 'admin' ? 'user' : 'admin'
    setError(null)

    setRows((prev) =>
      prev.map((row) =>
        row.id === userRow.id ? { ...row, role: nextRole } : row
      )
    )

    startTransition(async () => {
      const res = await updateUserRole(userRow.id, nextRole)
      if (res.error) {
        setRows((prev) =>
          prev.map((row) =>
            row.id === userRow.id ? { ...row, role: userRow.role } : row
          )
        )
        setError(res.error)
      }
    })
  }

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#223638] bg-[#142123]/85">
        <table className="w-full min-w-[600px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#223638] bg-[#0D1617]/70 text-[10px] font-semibold tracking-[0.12em] text-[#8FA5A6] uppercase">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3 text-right">Watched</th>
              <th className="px-4 py-3 text-right">Liked</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#223638]/70">
            {rows.map((row) => {
              const isSelf = row.id === currentUserId
              return (
                <tr
                  key={row.id}
                  className="transition-colors hover:bg-[#0D1617]/40"
                >
                  <td className="px-4 py-3 font-medium text-[#E6EFEF]">
                    {row.username}
                    {isSelf && (
                      <span className="ml-2 text-[10px] text-[#8FA5A6]">
                        (you)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={row.role === 'admin' ? 'gold' : 'slate'}>
                      {row.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right text-[#E6EFEF] tabular-nums">
                    {row.watchedCount}
                  </td>
                  <td className="px-4 py-3 text-right text-[#E6EFEF] tabular-nums">
                    {row.likedCount}
                  </td>
                  <td className="px-4 py-3 text-[#8FA5A6]">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={isPending || isSelf}
                      onClick={() => handleToggleRole(row)}
                      className="rounded-md border border-[#223638] bg-[#0D1617]/80 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-[#E6EFEF] uppercase transition-colors hover:border-[#2EE59D] hover:text-[#2EE59D] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {row.role === 'admin' ? 'Demote' : 'Make Admin'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default UsersTable
