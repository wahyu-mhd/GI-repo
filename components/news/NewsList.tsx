'use client'

import {useMemo, useState} from 'react'
import type {NewsItem} from '@/lib/newsFileStore'
import {Badge} from '@/components/ui/badge'
import {Card, CardContent} from '@/components/ui/card'
import Image from 'next/image'
import {Link} from '@/navigation'

type Props = {
  items: NewsItem[]
  sortLabel: string
  newestLabel: string
  oldestLabel: string
}

type SortOrder = 'newest' | 'oldest'

function getTimestamp(item: NewsItem) {
  const raw = item.date ?? item.createdAt ?? ''
  const ts = Date.parse(raw)
  return Number.isNaN(ts) ? 0 : ts
}

function NewsCard({item}: {item: NewsItem}) {
  const cardContent = (
    <Card className="group border-border transition-shadow duration-300 hover:shadow-md">
      <CardContent className="flex gap-4 p-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
          <Image src={item.image} alt={item.title} fill sizes="96px" className="object-cover" />
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h3 className="line-clamp-2 text-base font-semibold text-card-foreground">{item.title}</h3>
              <p className="line-clamp-2 text-sm text-muted-foreground">{item.excerpt}</p>
            </div>
            {item.tag && <Badge variant="secondary">{item.tag}</Badge>}
          </div>
          {item.date && <p className="text-xs text-muted-foreground">{item.date}</p>}
        </div>
      </CardContent>
    </Card>
  )

  return (
    <Link href={`/news/${item.id}`} className="block">
      {cardContent}
    </Link>
  )
}

export function NewsList({items, sortLabel, newestLabel, oldestLabel}: Props) {
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')

  const sortedItems = useMemo(() => {
    const next = [...items]
    next.sort((a, b) => {
      const diff = getTimestamp(b) - getTimestamp(a)
      return sortOrder === 'newest' ? diff : -diff
    })
    return next
  }, [items, sortOrder])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
        <span>{sortLabel}</span>
        <select
          className="rounded-md border border-input bg-background px-2 py-1 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          value={sortOrder}
          onChange={event => setSortOrder(event.target.value as SortOrder)}
        >
          <option value="newest">{newestLabel}</option>
          <option value="oldest">{oldestLabel}</option>
        </select>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {sortedItems.map(item => (
          <NewsCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  )
}
