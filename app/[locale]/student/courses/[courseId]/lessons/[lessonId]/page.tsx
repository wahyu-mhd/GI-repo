import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/navigation'
import { getAuthContext } from '@/lib/auth'
import { requireCourseAccess } from '@/lib/permissions'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { getLessonByIdFile, getModuleByIdFile, getModulesByCourseFile, getLessonsByModuleFile } from '@/lib/moduleLessonFileStore'
import { LessonContent } from '@/components/lesson/LessonContent'
import { LessonCompletion } from '@/components/lesson/LessonCompletion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type Props = { params: Promise<{ courseId: string; lessonId: string }> }

function safeResourceUrl(raw: string | undefined) {
  if (!raw) return null
  try {
    const url = new URL(raw, 'http://localhost')
    if (url.origin === 'http://localhost' && !raw.startsWith('/')) return null
    if (!['http:', 'https:'].includes(url.protocol)) return null
    return raw
  } catch {
    return null
  }
}

function getVideoSource(raw: string | undefined) {
  const value = safeResourceUrl(raw)
  if (!value) return null
  try {
    const url = new URL(value, 'http://localhost')
    const host = url.hostname.toLowerCase()
    if (host === 'youtube.com' || host === 'www.youtube.com') {
      const id = url.searchParams.get('v')
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? { kind: 'embed' as const, src: `https://www.youtube.com/embed/${id}` } : null
    }
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1)
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? { kind: 'embed' as const, src: `https://www.youtube.com/embed/${id}` } : null
    }
    if (/\.(mp4|webm|ogg)(\?|$)/i.test(url.pathname + url.search)) return { kind: 'file' as const, src: value }
    return null
  } catch {
    return null
  }
}

export default async function LessonPage({ params }: Props) {
  const { courseId, lessonId } = await params
  const t = await getTranslations('student.lesson')
  const context = await getAuthContext()
  if (!context) return notFound()
  if (await requireCourseAccess(context, courseId)) return notFound()

  const supabase = await createSupabaseServerClient()
  const { data: courseData } = await supabase.from('courses').select('id, title').eq('id', courseId).single()
  const lesson = await getLessonByIdFile(lessonId)
  if (!courseData || !lesson) return notFound()

  const modules = await getModulesByCourseFile(courseId)
  const lessonModule = lesson.moduleId ? await getModuleByIdFile(lesson.moduleId) : undefined
  if (!modules.some(module => module.id === lesson.moduleId) || !lessonModule) return notFound()

  const lessonGroups = await Promise.all(modules.map(module => getLessonsByModuleFile(module.id)))
  const orderedLessons = lessonGroups.flat()
  const currentIndex = orderedLessons.findIndex(item => item.id === lesson.id)
  if (currentIndex < 0) return notFound()
  const previousLesson = orderedLessons[currentIndex - 1]
  const nextLesson = orderedLessons[currentIndex + 1]
  const video = getVideoSource(lesson.videoUrl)
  const pdfUrl = safeResourceUrl(lesson.pdfUrl)

  return (
    <article className="mx-auto w-full max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/student/courses/${courseId}#modules`} className="text-sm text-primary hover:underline">{t('backToCourse')}</Link>
        <span className="text-sm text-muted-foreground">{t('lessonPosition', { current: currentIndex + 1, total: orderedLessons.length })}</span>
      </div>

      <header className="space-y-3">
        <p className="text-sm font-medium text-primary">{courseData.title} · {lessonModule.title}</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{lesson.title}</h1>
        <p className="text-sm text-muted-foreground">{t('readingDescription')}</p>
      </header>

      {video && <Card className="overflow-hidden"><CardContent className="p-0">{video.kind === 'embed' ? <div className="aspect-video bg-black"><iframe src={video.src} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen title={t('videoTitle')} /></div> : <video src={video.src} controls preload="metadata" className="aspect-video w-full bg-black object-contain" />}</CardContent></Card>}

      <Card className="border-0 shadow-none sm:border sm:shadow-sm">
        <CardContent className="prose prose-slate max-w-none p-0 text-base leading-8 dark:prose-invert sm:p-8">
          <LessonContent content={lesson.content} />
        </CardContent>
      </Card>

      {pdfUrl && <Card><CardHeader><CardTitle>{t('pdfTitle')}</CardTitle></CardHeader><CardContent className="space-y-4"><div className="aspect-[4/5] overflow-hidden rounded-xl border bg-muted sm:aspect-[16/10]"><iframe src={pdfUrl} title={t('pdfTitle')} className="h-full w-full" /></div><a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">{t('openPdf')}</a></CardContent></Card>}

      <div className="flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-2">{previousLesson ? <Button asChild variant="outline"><Link href={`/student/courses/${courseId}/lessons/${previousLesson.id}`}>{t('previous')}</Link></Button> : <Button variant="outline" disabled>{t('previous')}</Button>}{nextLesson ? <Button asChild variant="outline"><Link href={`/student/courses/${courseId}/lessons/${nextLesson.id}`}>{t('next')}</Link></Button> : <Button variant="outline" disabled>{t('next')}</Button>}</div><LessonCompletion courseId={courseId} lessonId={lesson.id} totalLessons={orderedLessons.length} /></div>
    </article>
  )
}
