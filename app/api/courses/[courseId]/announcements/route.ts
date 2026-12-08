import { NextResponse } from 'next/server'
import {
  addAnnouncement,
  getAnnouncementThreadByCourse,
} from '@/lib/announcementFileStore'
import { getAuthContext } from '@/lib/auth'
import { requireCourseAccess, requireTeacherOrSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const access = await requireCourseAccess(context, courseId)
  if (access) return access
  const announcements = await getAnnouncementThreadByCourse(courseId)
  return NextResponse.json(announcements)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params
  const guard = await requireTeacherOrSuperuser()
  if (guard.response) return guard.response
  const access = await requireCourseAccess(guard.context, courseId)
  if (access) return access

  try {
    const body = (await req.json()) as { message?: string }
    const message = body.message?.trim()
    const authorName = guard.context.profile.displayName

    if (!message || !authorName) {
      return NextResponse.json({ error: 'authorName and message are required' }, { status: 400 })
    }

    const created = await addAnnouncement({
      courseId,
      authorName,
      authorId: guard.context.user.id,
      message,
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error('POST /api/courses/[courseId]/announcements error', error)
    return NextResponse.json({ error: 'Failed to create announcement' }, { status: 500 })
  }
}
