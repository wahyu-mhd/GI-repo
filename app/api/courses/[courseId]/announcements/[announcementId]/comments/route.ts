import { NextResponse } from 'next/server'
import {
  addAnnouncementComment,
  getAnnouncementByIdFile,
  getCommentsForAnnouncementFile,
} from '@/lib/announcementFileStore'
import { getAuthContext } from '@/lib/auth'
import { requireCourseAccess } from '@/lib/permissions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ courseId: string; announcementId: string }> }
) {
  const { courseId, announcementId } = await params
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const announcement = await getAnnouncementByIdFile(announcementId)
  if (!announcement || announcement.courseId !== courseId) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const access = await requireCourseAccess(context, announcement.courseId)
  if (access) return access
  const comments = await getCommentsForAnnouncementFile(announcementId)
  return NextResponse.json(comments)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ courseId: string; announcementId: string }> }
) {
  const { courseId, announcementId } = await params
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const announcement = await getAnnouncementByIdFile(announcementId)
  if (!announcement || announcement.courseId !== courseId) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const access = await requireCourseAccess(context, courseId)
  if (access) return access

  try {
    const body = (await req.json()) as { message?: string; authorName?: string }
    const message = body.message?.trim()
    const authorName = context.profile.displayName

    if (!message || !authorName) {
      return NextResponse.json({ error: 'authorName and message are required' }, { status: 400 })
    }

    const created = await addAnnouncementComment({
      announcementId,
      authorName,
      authorId: context.user.id,
      message,
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error('POST /api/courses/[courseId]/announcements/[announcementId]/comments error', error)
    return NextResponse.json({ error: 'Failed to create comment' }, { status: 500 })
  }
}
