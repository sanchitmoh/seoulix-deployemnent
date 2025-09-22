"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Users,
  Briefcase,
  Calendar,
  TrendingUp,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  ArrowRight,
  MapPin,
} from "lucide-react"
import Link from "next/link"
import { API_BASE_URL } from "@/lib/api-config"

export default function EmployerDashboardPage() {
  // Live stats from backend
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    interviewsScheduled: 0,
    candidatesHired: 0,
    profileViews: 0,
  })
  const [recentApplications, setRecentApplications] = useState<Array<{
    id: number
    candidateName: string
    position: string
    appliedDate: string
    status: string
    avatar?: string
    location?: string
    userId?: number
    jobId?: number
  }>>([])

  const [upcomingInterviews, setUpcomingInterviews] = useState<Array<{
    id: number
    candidateName: string
    position: string
    date: string
    time: string
    type: string
    interviewer?: string
  }>>([])

  function getEmployerId() {
    if (typeof document === "undefined") return ""
    const match = document.cookie.match(/(?:^|;\s*)employer_id=([^;]+)/)
    return match ? decodeURIComponent(match[1]) : ""
  }

  useEffect(() => {
    const employerId = getEmployerId()
    const qp = employerId ? `?company_id=${encodeURIComponent(employerId)}&employer_id=${encodeURIComponent(employerId)}` : ''
    // Load interviews
    ;(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/interviews`, { credentials: 'include' })
        const json = await res.json()
        if (json && json.success && Array.isArray(json.data)) {
          const mapped = json.data.map((r: any) => ({
            id: Number(r.id),
            candidateName: r.candidateName || 'Candidate',
            position: r.position || '',
            date: r.date ? new Date(r.date).toISOString().split('T')[0] : '',
            time: r.time || '',
            type: r.type || 'video',
            interviewer: r.interviewer || '',
          }))
          setUpcomingInterviews(mapped.slice(0, 5))
          // Update interview count (scheduled/upcoming)
          const upcomingCount = mapped.filter((i: any) => {
            const d = i.date ? new Date(i.date) : null
            return d ? d.getTime() >= Date.now() : true
          }).length
          setStats((s) => ({ ...s, interviewsScheduled: upcomingCount }))
        }
      } catch {}
    })()

    // Load recent applicants: pick first job and fetch candidates
    ;(async () => {
      try {
        const jobsUrl = `${API_BASE_URL}/employer/jobs/list${qp}`
        const jres = await fetch(jobsUrl, { credentials: 'include' })
        const jjson = await jres.json()
        const jobs: any[] = Array.isArray(jjson?.data) ? jjson.data : []
        const totalJobs = jobs.length
        const activeJobs = jobs.filter((x: any) => {
          const status = String(x.status || x.job_status || x.is_active || '').toLowerCase()
          return status === 'active' || status === '1' || status === 'open' || status === 'published'
        }).length

        // Aggregate candidates and hired across up to first 5 jobs for performance
        let totalApplications = 0
        let candidatesHired = 0

        const maxJobs = jobs.slice(0, 5)
        const firstJobId = totalJobs > 0 ? Number(jobs[0].id || jobs[0].job_id || jobs[0].jobId) : 0
        if (!firstJobId) {
          setStats((s) => ({ ...s, totalJobs, activeJobs }))
          return
        }
        const cUrl = `${API_BASE_URL}/employer/jobs/${encodeURIComponent(firstJobId)}/candidates${qp ? `&${qp.slice(1)}` : ''}`
        const cres = await fetch(cUrl, { credentials: 'include' })
        const cjson = await cres.json()
        if (cjson && cjson.success && Array.isArray(cjson.data)) {
          const mapped = cjson.data.map((r: any, idx: number) => ({
            id: Number(r.id || idx + 1),
            candidateName: r.emp_name || r.name || r.candidateName || 'Applicant',
            position: r.job_title || r.position || '',
            appliedDate: (r.applied_at || r.created_at || new Date().toISOString()).split('T')[0],
            status: (r.status || 'pending').toLowerCase(),
            avatar: r.avatar_url || undefined,
            location: r.location || r.city || undefined,
            userId: Number(r.user_id || r.userId || 0),
            jobId: firstJobId,
          }))
          setRecentApplications(mapped.slice(0, 10))
          totalApplications += cjson.data.length
          candidatesHired += cjson.data.filter((r: any) => String(r.status || '').toLowerCase() === 'hired' || String(r.status || '').toLowerCase() === 'selected').length
        }

        // Fetch additional jobs' candidates to improve totals
        for (let j = 1; j < maxJobs.length; j++) {
          try {
            const jid = Number(maxJobs[j].id || maxJobs[j].job_id || maxJobs[j].jobId)
            if (!jid) continue
            const url = `${API_BASE_URL}/employer/jobs/${encodeURIComponent(jid)}/candidates${qp ? `&${qp.slice(1)}` : ''}`
            const r = await fetch(url, { credentials: 'include' })
            const jj = await r.json()
            if (jj && jj.success && Array.isArray(jj.data)) {
              totalApplications += jj.data.length
              candidatesHired += jj.data.filter((x: any) => String(x.status || '').toLowerCase() === 'hired' || String(x.status || '').toLowerCase() === 'selected').length
            }
          } catch {}
        }

        setStats((s) => ({
          ...s,
          totalJobs,
          activeJobs,
          totalApplications,
          candidatesHired,
        }))
      } catch {}
    })()
  }, [])

  async function scheduleInterview(params: { userId: number; jobId: number; startISO: string; durationMinutes?: number; type?: string; mode?: string; meetLink?: string; notes?: string }) {
    try {
      const payload = {
        user_id: params.userId,
        job_id: params.jobId,
        start_datetime: params.startISO,
        duration_minutes: params.durationMinutes ?? 60,
        interview_type: params.type ?? 'online',
        mode: params.mode ?? 'Video',
        meet_link: params.meetLink ?? undefined,
        description: params.notes ?? undefined,
      }
      const res = await fetch(`${API_BASE_URL}/interviews/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      return json
    } catch (e) {
      return { success: false }
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "reviewed":
        return "bg-blue-100 text-blue-800"
      case "shortlisted":
        return "bg-green-100 text-green-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />
      case "reviewed":
        return <Eye className="h-4 w-4" />
      case "shortlisted":
        return <CheckCircle className="h-4 w-4" />
      case "rejected":
        return <XCircle className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 rounded-2xl p-6 text-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Welcome back, John!</h1>
            <p className="text-emerald-100">Here's what's happening with your recruitment today</p>
          </div>
          <div className="mt-4 md:mt-0 flex space-x-3">
            <Link href="/employers/dashboard/jobs">
              <Button variant="secondary" className="bg-white/20 hover:bg-white/30 text-white border-white/30">
                <Plus className="h-4 w-4 mr-2" />
                Post New Job
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Briefcase className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.totalJobs}</p>
                <p className="text-sm text-gray-600">Total Jobs</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.activeJobs}</p>
                <p className="text-sm text-gray-600">Active Jobs</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.totalApplications}</p>
                <p className="text-sm text-gray-600">Applications</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-8 w-8 text-orange-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.interviewsScheduled}</p>
                <p className="text-sm text-gray-600">Interviews</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.candidatesHired}</p>
                <p className="text-sm text-gray-600">Hired</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-8 w-8 text-indigo-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.profileViews}</p>
                <p className="text-sm text-gray-600">Profile Views</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-emerald-600" />
              <span>Recent Applications</span>
            </CardTitle>
            <Link href="/employers/dashboard/jobs">
              <Button variant="outline" size="sm">
                View All
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentApplications.map((application) => (
              <div
                key={application.id}
                className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage src={application.avatar || "/placeholder.svg"} alt={application.candidateName} />
                  <AvatarFallback className="bg-emerald-100 text-emerald-600">
                    {application.candidateName
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{application.candidateName}</p>
                  <p className="text-sm text-gray-600 truncate">{application.position}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <MapPin className="h-3 w-3 text-gray-400" />
                    <span className="text-xs text-gray-500">{application.location}</span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-500">
                      {new Date(application.appliedDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={`${getStatusColor(application.status)} flex items-center space-x-1`}
                >
                  {getStatusIcon(application.status)}
                  <span className="capitalize">{application.status}</span>
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Upcoming Interviews */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-emerald-600" />
              <span>Upcoming Interviews</span>
            </CardTitle>
            <Link href="/employers/dashboard/interview-tracker">
              <Button variant="outline" size="sm">
                View All
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingInterviews.map((interview) => (
              <div
                key={interview.id}
                className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <Calendar className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{interview.candidateName}</p>
                  <p className="text-sm text-gray-600 truncate">{interview.position}</p>
                  <div className="flex items-center space-x-2 mt-1 text-xs text-gray-500">
                    <span>{new Date(interview.date).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{interview.time}</span>
                    <span>•</span>
                    <span className="capitalize">{interview.type}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Interviewer</p>
                  <p className="text-sm font-medium text-gray-900">{interview.interviewer}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href="/employers/dashboard/jobs">
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center space-y-2 hover:bg-emerald-50 hover:border-emerald-300 bg-transparent"
              >
                <Plus className="h-6 w-6 text-emerald-600" />
                <span>Post New Job</span>
              </Button>
            </Link>
            <Link href="/employers/dashboard/interview-tracker">
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center space-y-2 hover:bg-blue-50 hover:border-blue-300 bg-transparent"
              >
                <Calendar className="h-6 w-6 text-blue-600" />
                <span>Schedule Interview</span>
              </Button>
            </Link>
            <Link href="/employers/dashboard/jobs">
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center space-y-2 hover:bg-purple-50 hover:border-purple-300 bg-transparent"
              >
                <Users className="h-6 w-6 text-purple-600" />
                <span>View Candidates</span>
              </Button>
            </Link>
            <Link href="/employers/dashboard/profile">
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center space-y-2 hover:bg-orange-50 hover:border-orange-300 bg-transparent"
              >
                <TrendingUp className="h-6 w-6 text-orange-600" />
                <span>Company Profile</span>
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
