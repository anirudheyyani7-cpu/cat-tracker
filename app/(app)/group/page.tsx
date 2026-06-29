'use client'

/**
 * Study Group — create/join a group, view leaderboard with weekly hours and streaks.
 * No chat or content sharing. Pure accountability through visibility.
 */

import { useEffect, useState, useCallback } from 'react'
import { Users, Copy, LogIn, Plus, LogOut } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/features/shared/EmptyState'
import { useStudyStreak } from '@/hooks/useStudyStreak'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { generateInviteCode, weekStartDate } from '@/lib/utils'
import { MAX_STUDY_GROUP_SIZE, INVITE_CODE_LENGTH } from '@/constants/study'
import type { StudyGroup, StudyGroupMember, Profile, DailyLog } from '@/types'

interface MemberStats {
  user_id: string
  display_name: string
  weekly_minutes: number
  streak: number
  rank: number
}

export default function GroupPage() {
  const [userId, setUserId] = useState<string | null>(null)
  const [group, setGroup] = useState<StudyGroup | null>(null)
  const [members, setMembers] = useState<MemberStats[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showJoinDialog, setShowJoinDialog] = useState(false)
  const [groupName, setGroupName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const streak = useStudyStreak(userId ?? undefined)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))
  }, [])

  const loadGroup = useCallback(async () => {
    if (!userId) return
    setIsLoading(true)
    const supabase = createClient()

    // Check if user is in a group
    const { data: membership } = await supabase
      .from('study_group_members')
      .select('group_id')
      .eq('user_id', userId)
      .single()

    if (!membership) {
      setGroup(null)
      setIsLoading(false)
      return
    }

    const { data: groupData } = await supabase
      .from('study_groups')
      .select('*')
      .eq('id', membership.group_id)
      .single()

    setGroup(groupData)

    // Load members
    const { data: memberRows } = await supabase
      .from('study_group_members')
      .select('user_id')
      .eq('group_id', membership.group_id)

    if (!memberRows?.length) {
      setIsLoading(false)
      return
    }

    const memberIds = memberRows.map((m: { user_id: string }) => m.user_id)
    const weekStart = weekStartDate()
    const today = new Date().toISOString().split('T')[0]

    const [{ data: profiles }, { data: weeklyLogs }] = await Promise.all([
      supabase.from('profiles').select('user_id, display_name').in('user_id', memberIds),
      supabase
        .from('daily_logs')
        .select('user_id, log_date, total_minutes_studied')
        .in('user_id', memberIds)
        .gte('log_date', weekStart)
        .lte('log_date', today),
    ])

    const weeklyMap = new Map<string, number>()
    weeklyLogs?.forEach((l: { user_id: string; total_minutes_studied: number }) => {
      weeklyMap.set(l.user_id, (weeklyMap.get(l.user_id) ?? 0) + l.total_minutes_studied)
    })

    const stats: MemberStats[] = (profiles ?? []).map((p: { user_id: string; display_name: string }) => ({
      user_id: p.user_id,
      display_name: p.display_name,
      weekly_minutes: weeklyMap.get(p.user_id) ?? 0,
      streak: p.user_id === userId ? streak.current_streak : 0,
      rank: 0,
    }))

    // Rank by weekly minutes
    stats.sort((a, b) => b.weekly_minutes - a.weekly_minutes)
    stats.forEach((s, i) => (s.rank = i + 1))

    setMembers(stats)
    setIsLoading(false)
  }, [userId, streak.current_streak])

  useEffect(() => {
    loadGroup()
  }, [loadGroup])

  async function createGroup() {
    if (!groupName.trim() || !userId) return
    setIsSaving(true)
    const supabase = createClient()
    const code = generateInviteCode(INVITE_CODE_LENGTH)

    const { data: newGroup, error: groupError } = await supabase
      .from('study_groups')
      .insert({ name: groupName.trim(), invite_code: code, created_by: userId })
      .select()
      .single()

    if (groupError || !newGroup) {
      toast.error('Failed to create group')
      setIsSaving(false)
      return
    }

    const { error: memberError } = await supabase
      .from('study_group_members')
      .insert({ group_id: newGroup.id, user_id: userId })

    if (memberError) {
      toast.error('Failed to join group')
      setIsSaving(false)
      return
    }

    toast.success(`Group "${groupName}" created! Invite code: ${code}`)
    setShowCreateDialog(false)
    setGroupName('')
    loadGroup()
    setIsSaving(false)
  }

  async function joinGroup() {
    if (!inviteCode.trim() || !userId) return
    setIsSaving(true)
    const supabase = createClient()

    const { data: foundGroup, error } = await supabase
      .from('study_groups')
      .select('*')
      .eq('invite_code', inviteCode.toUpperCase().trim())
      .single()

    if (error || !foundGroup) {
      toast.error('Invalid invite code')
      setIsSaving(false)
      return
    }

    // Check group size
    const { count } = await supabase
      .from('study_group_members')
      .select('*', { count: 'exact' })
      .eq('group_id', foundGroup.id)

    if ((count ?? 0) >= MAX_STUDY_GROUP_SIZE) {
      toast.error(`This group is full (max ${MAX_STUDY_GROUP_SIZE} members)`)
      setIsSaving(false)
      return
    }

    const { error: joinError } = await supabase
      .from('study_group_members')
      .insert({ group_id: foundGroup.id, user_id: userId })

    if (joinError) {
      toast.error('Failed to join group')
    } else {
      toast.success(`Joined "${foundGroup.name}"!`)
      setShowJoinDialog(false)
      setInviteCode('')
      loadGroup()
    }
    setIsSaving(false)
  }

  async function leaveGroup() {
    if (!userId || !group) return
    const supabase = createClient()
    await supabase
      .from('study_group_members')
      .delete()
      .eq('user_id', userId)
      .eq('group_id', group.id)
    setGroup(null)
    setMembers([])
    toast.success('Left group')
  }

  const RANK_COLORS = ['text-yellow-400', 'text-slate-400', 'text-orange-600']

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64 w-full" /></div>
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Study Group</h1>

      {!group ? (
        <EmptyState
          icon={Users}
          title="No study group yet"
          description={`Join or create a group of up to ${MAX_STUDY_GROUP_SIZE} people for weekly accountability. You'll see each other's study hours and streaks.`}
        >
          <div className="flex flex-col gap-2 w-full max-w-xs mt-4">
            <Button onClick={() => setShowCreateDialog(true)} className="w-full gap-2">
              <Plus className="h-4 w-4" />Create Group
            </Button>
            <Button variant="outline" onClick={() => setShowJoinDialog(true)} className="w-full gap-2">
              <LogIn className="h-4 w-4" />Join with Code
            </Button>
          </div>
        </EmptyState>
      ) : (
        <>
          {/* Group header */}
          <Card>
            <CardContent className="py-3 px-4 flex items-center justify-between">
              <div>
                <p className="font-semibold">{group.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-muted-foreground">Code:</span>
                  <code className="text-xs font-mono bg-secondary px-1.5 py-0.5 rounded">{group.invite_code}</code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(group.invite_code)
                      toast.success('Copied!')
                    }}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-danger gap-1.5"
                onClick={leaveGroup}
              >
                <LogOut className="h-3.5 w-3.5" />
                Leave
              </Button>
            </CardContent>
          </Card>

          {/* Leaderboard */}
          <Card>
            <CardHeader>
              <CardTitle>This Week's Leaderboard</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {members.length === 0 ? (
                <p className="text-sm text-muted-foreground">No data yet this week.</p>
              ) : (
                members.map((member) => {
                  const hours = Math.floor(member.weekly_minutes / 60)
                  const mins = member.weekly_minutes % 60
                  const timeStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
                  const isMe = member.user_id === userId

                  return (
                    <div
                      key={member.user_id}
                      className={`flex items-center gap-3 p-3 rounded-xl ${isMe ? 'bg-primary/10' : 'bg-secondary'}`}
                    >
                      <span className={`text-lg font-bold tabular-nums w-7 text-center ${RANK_COLORS[member.rank - 1] ?? 'text-muted-foreground'}`}>
                        {member.rank}
                      </span>
                      <div className="flex-1">
                        <p className={`text-sm font-medium ${isMe ? 'text-primary' : 'text-foreground'}`}>
                          {member.display_name}{isMe && ' (you)'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold tabular-nums">{timeStr}</p>
                        <p className="text-xs text-muted-foreground">this week</p>
                      </div>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Create dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Study Group</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Label>Group Name</Label>
            <Input placeholder="CAT 2026 Grind" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
            <Button onClick={createGroup} disabled={isSaving || !groupName.trim()}>
              {isSaving ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Join dialog */}
      <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Join Group</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Label>Invite Code</Label>
            <Input
              placeholder="ABC123"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              maxLength={INVITE_CODE_LENGTH}
              className="font-mono tracking-widest text-center text-lg"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowJoinDialog(false)}>Cancel</Button>
            <Button onClick={joinGroup} disabled={isSaving || inviteCode.length < INVITE_CODE_LENGTH}>
              {isSaving ? 'Joining...' : 'Join'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

