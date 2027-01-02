'use client'

import {useEffect, useMemo, useState} from 'react'
import {useLocale, useTranslations} from 'next-intl'
import {Button} from '@/components/ui/button'
import {Input} from '@/components/ui/input'
import {Textarea} from '@/components/ui/textarea'
import {apiGet, apiPost} from '@/lib/api'
import {Badge} from '@/components/ui/badge'

type Announcement = {
  id: string
  courseId: string
  authorName: string
  message: string
  createdAt: string
}

type AnnouncementComment = {
  id: string
  announcementId: string
  authorName: string
  message: string
  createdAt: string
}

type AnnouncementThread = Announcement & {comments: AnnouncementComment[]}

type Props = {
  courseId: string
  viewerName: string
  canCreate?: boolean
}

export function CourseAnnouncements({courseId, viewerName, canCreate}: Props) {
  const t = useTranslations('announcements')
  const locale = useLocale()

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale || 'en', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),
    [locale]
  )

  const formatDate = (iso: string) => dateFormatter.format(new Date(iso))

  const [threads, setThreads] = useState<AnnouncementThread[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [announcementDraft, setAnnouncementDraft] = useState('')
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [postingAnnouncement, setPostingAnnouncement] = useState(false)
  const [postingComment, setPostingComment] = useState<Record<string, boolean>>({})
  const [searchTerm, setSearchTerm] = useState('')

  const sortedThreads = useMemo(
    () =>
      [...threads].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [threads]
  )
  const filteredThreads = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase()
    if (!normalized) return sortedThreads
    return sortedThreads.filter(thread => {
      const commentText = thread.comments
        .map(comment => `${comment.authorName} ${comment.message}`)
        .join(' ')
      const haystack = [
        thread.authorName,
        thread.message,
        commentText,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalized)
    })
  }, [searchTerm, sortedThreads])

  const loadAnnouncements = async () => {
    try {
      setError(null)
      setLoading(true)
      const res = await apiGet(`/api/courses/${courseId}/announcements`, {cache: 'no-store'})
      if (!res.ok) throw new Error('Failed to load announcements')
      const data = (await res.json()) as AnnouncementThread[]
      setThreads(data)
    } catch (err) {
      console.error(err)
      setError(t('loadError'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnnouncements()
  }, [courseId, t])

  const handleCreate = async () => {
    if (!announcementDraft.trim()) return
    setPostingAnnouncement(true)
    try {
      const res = await apiPost(`/api/courses/${courseId}/announcements`, {
        authorName: viewerName,
        message: announcementDraft,
      })
      if (!res.ok) throw new Error('Failed to create announcement')

      setAnnouncementDraft('')
      await loadAnnouncements()
    } catch (err) {
      console.error(err)
      setError(t('createError'))
    } finally {
      setPostingAnnouncement(false)
    }
  }

  const handleComment = async (announcementId: string) => {
    const draft = commentDrafts[announcementId]?.trim()
    if (!draft) return

    setPostingComment(prev => ({...prev, [announcementId]: true}))
    try {
      const res = await apiPost(
        `/api/courses/${courseId}/announcements/${announcementId}/comments`,
        {authorName: viewerName, message: draft}
      )
      if (!res.ok) throw new Error('Failed to post comment')

      setCommentDrafts(prev => ({...prev, [announcementId]: ''}))

      const commentsRes = await apiGet(
        `/api/courses/${courseId}/announcements/${announcementId}/comments`,
        {cache: 'no-store'}
      )
      const comments = (await commentsRes.json()) as AnnouncementComment[]
      setThreads(prev =>
        prev.map(thread => (thread.id === announcementId ? {...thread, comments} : thread))
      )
    } catch (err) {
      console.error(err)
      setError(t('commentError'))
    } finally {
      setPostingComment(prev => ({...prev, [announcementId]: false}))
    }
  }

  return (
    <div className="min-w-0 space-y-4 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{t('title')}</h2>
          <p className="text-xs text-muted-foreground">{t('description')}</p>
        </div>
        {threads.length > 0 && <Badge variant="secondary">{threads.length} updates</Badge>}
      </div>

      {canCreate && (
        <div className="space-y-2 rounded-md border bg-muted/50 p-3">
          <p className="text-xs font-semibold text-foreground">{t('newTitle')}</p>
          <Textarea
            value={announcementDraft}
            onChange={e => setAnnouncementDraft(e.target.value)}
            placeholder={t('announcementPlaceholder')}
            rows={3}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{t('postingAs', {name: viewerName})}</span>
            <Button
              size="sm"
              onClick={handleCreate}
              disabled={postingAnnouncement || !announcementDraft.trim()}
            >
              {postingAnnouncement ? t('posting') : t('postAnnouncement')}
            </Button>
          </div>
        </div>
      )}

      <div className="max-w-md">
        <Input
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
        />
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading && !error && <p className="text-sm text-muted-foreground">{t('loading')}</p>}

      {!loading && !error && sortedThreads.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {canCreate ? t('emptyCreate') : t('emptyView')}
        </p>
      )}

      {!loading && !error && sortedThreads.length > 0 && filteredThreads.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('noResults')}</p>
      )}

      <div className="space-y-3">
        {filteredThreads.map(thread => (
          <div
            key={thread.id}
            className="rounded-2xl border border-border bg-muted/40 p-4 shadow-sm"
          >
            <div className="flex gap-3">
              <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-blue-600 text-white">
                <span className="text-sm font-semibold tracking-wide">AN</span>
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{thread.message}</p>
                    {new Date(thread.createdAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000 && <Badge className="mt-2">{t('newUpdate')}</Badge>}
                    <p className="text-xs text-muted-foreground">
                      {thread.authorName} - {formatDate(thread.createdAt)}
                    </p>
                  </div>
                </div>

                {thread.comments.length > 0 && (
                  <div className="mt-3 space-y-2 rounded-md bg-card/70 p-3 text-sm text-foreground">
                    {thread.comments.map(comment => (
                      <div key={comment.id} className="flex justify-between gap-2">
                        <div>
                          <p className="font-medium text-foreground">{comment.authorName}</p>
                          <p className="text-sm">{comment.message}</p>
                        </div>
                        <p className="min-w-[80px] text-right text-[11px] text-muted-foreground">
                          {formatDate(comment.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 space-y-2 rounded-md border border-slate-200 bg-white p-3">
                  <Textarea
                    value={commentDrafts[thread.id] ?? ''}
                    onChange={e =>
                      setCommentDrafts(prev => ({...prev, [thread.id]: e.target.value}))
                    }
                    placeholder={t('commentPlaceholder')}
                    rows={2}
                  />
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{t('commentingAs', {name: viewerName})}</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleComment(thread.id)}
                      disabled={
                        postingComment[thread.id] || !(commentDrafts[thread.id] ?? '').trim()
                      }
                    >
                      {postingComment[thread.id] ? t('commentPosting') : t('postComment')}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
