'use client'

/**
 * Settings — profile, study goals, timer prefs, theme, data export, notifications.
 */

import { useEffect, useState } from 'react'
import { Sun, Moon, Download, LogOut, Trash2, Bell, Target, Clock, User } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { useTheme } from '@/components/features/shared/ThemeProvider'
import { useAttempt } from '@/hooks/useAttempt'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { Profile, NotificationPreferences } from '@/types'
import { DEFAULT_DAILY_GOAL_MINUTES } from '@/constants/study'

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme()
  const { attempts, activeAttempt, setActiveAttempt } = useAttempt()
  const [userId, setUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [dailyGoal, setDailyGoal] = useState(String(DEFAULT_DAILY_GOAL_MINUTES))
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)

      const [{ data: profileData }, { data: notifData }] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).single(),
        supabase.from('notification_preferences').select('*').eq('user_id', user.id).single(),
      ])

      if (profileData) {
        setProfile(profileData)
        setDisplayName(profileData.display_name ?? '')
        setDailyGoal(String(profileData.daily_study_goal_minutes ?? DEFAULT_DAILY_GOAL_MINUTES))
      }
      if (notifData) setNotifPrefs(notifData)
      setIsLoading(false)
    }
    load()
  }, [])

  async function saveProfile() {
    if (!userId) return
    setIsSaving(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .upsert({
        user_id: userId,
        display_name: displayName,
        daily_study_goal_minutes: parseInt(dailyGoal) || DEFAULT_DAILY_GOAL_MINUTES,
        updated_at: new Date().toISOString(),
      })
    if (error) toast.error('Failed to save profile')
    else toast.success('Profile updated')
    setIsSaving(false)
  }

  async function toggleNotifPref(field: keyof Pick<NotificationPreferences, 'daily_reminder_enabled' | 'streak_alerts_enabled' | 'weekly_summary_enabled' | 'mock_reminders_enabled'>) {
    if (!userId || !notifPrefs) return
    const newVal = !notifPrefs[field]
    const supabase = createClient()
    const { error } = await supabase
      .from('notification_preferences')
      .upsert({ user_id: userId, [field]: newVal, updated_at: new Date().toISOString() })
    if (error) toast.error('Failed to update preferences')
    else setNotifPrefs((prev) => prev ? { ...prev, [field]: newVal } : prev)
  }

  async function exportData() {
    if (!userId) return
    const supabase = createClient()
    const [{ data: sessions }, { data: mocks }, { data: progress }] = await Promise.all([
      supabase.from('study_sessions').select('*').eq('user_id', userId),
      supabase.from('mock_tests').select('*').eq('user_id', userId),
      supabase.from('topic_progress').select('*').eq('user_id', userId),
    ])
    const blob = new Blob(
      [JSON.stringify({ sessions, mocks, progress }, null, 2)],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `catalyse-export-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Data exported')
  }

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  async function handleDeleteAccount() {
    if (!confirm('Delete your account and all data? This cannot be undone.')) return
    toast.error('Please contact support to delete your account.')
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">Settings</h1>

      {/* Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <CardTitle>Profile</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label>Display Name</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Your name" />
          </div>
          <Button onClick={saveProfile} disabled={isSaving} size="sm">
            {isSaving ? 'Saving...' : 'Save Profile'}
          </Button>
        </CardContent>
      </Card>

      {/* Study Goals */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-muted-foreground" />
            <CardTitle>Study Goals</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label>Daily Goal (minutes)</Label>
            <Input
              type="number"
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
              min={15}
              max={720}
            />
            <p className="text-xs text-muted-foreground">
              Weekly target: {Math.round((parseInt(dailyGoal) || DEFAULT_DAILY_GOAL_MINUTES) * 7 / 60)}h
            </p>
          </div>
          <Button onClick={saveProfile} disabled={isSaving} size="sm">
            {isSaving ? 'Saving...' : 'Save Goals'}
          </Button>
        </CardContent>
      </Card>

      {/* Attempt management */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <CardTitle>Active Attempt</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {attempts.map((attempt) => (
            <button
              key={attempt.id}
              onClick={() => setActiveAttempt(attempt)}
              className={`w-full flex items-center justify-between p-3 rounded-xl border transition-colors ${
                activeAttempt?.id === attempt.id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-secondary text-foreground hover:border-primary/30'
              }`}
            >
              <span className="text-sm font-medium">
                {attempt.label === 'nov_2026' ? 'CAT 2026' : 'CAT 2027'}
              </span>
              <span className="text-xs text-muted-foreground">{attempt.exam_date}</span>
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Notifications */}
      {notifPrefs && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-muted-foreground" />
              <CardTitle>Notifications</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { field: 'daily_reminder_enabled' as const, label: 'Daily Study Reminder', desc: 'Reminder at 7 PM IST if daily goal not met' },
              { field: 'streak_alerts_enabled' as const, label: 'Streak at Risk', desc: 'Alert at 10 PM if no session logged today' },
              { field: 'weekly_summary_enabled' as const, label: 'Weekly Summary', desc: 'Sunday evening summary of your week' },
              { field: 'mock_reminders_enabled' as const, label: 'Mock Reminders', desc: 'Alert if no mock logged in 14+ days' },
            ].map(({ field, label, desc }) => (
              <div key={field} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
                <Switch
                  checked={notifPrefs[field]}
                  onCheckedChange={() => toggleNotifPref(field)}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Appearance */}
      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span className="text-sm font-medium">{theme === 'dark' ? 'Dark' : 'Light'} Mode</span>
            </div>
            <Switch checked={theme === 'light'} onCheckedChange={toggleTheme} />
          </div>
        </CardContent>
      </Card>

      {/* Data & Account */}
      <Card>
        <CardHeader><CardTitle>Data & Account</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Button variant="outline" onClick={exportData} className="w-full gap-2">
            <Download className="h-4 w-4" />
            Export All Data (JSON)
          </Button>
          <Button variant="outline" onClick={handleLogout} className="w-full gap-2 text-muted-foreground">
            <LogOut className="h-4 w-4" />
            Log Out
          </Button>
          <Button variant="outline" onClick={handleDeleteAccount} className="w-full gap-2 text-danger border-danger/30">
            <Trash2 className="h-4 w-4" />
            Delete Account
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
