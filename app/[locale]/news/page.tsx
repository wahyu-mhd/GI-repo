import { getTranslations, setRequestLocale } from "next-intl/server"
import { readNews } from "@/lib/newsFileStore"
import { NewsList } from "@/components/news/NewsList"
import { PublicSiteLayout } from "@/components/layouts/PublicSiteLayout"

export const dynamic = "force-dynamic"

export default async function NewsIndexPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: "news" })
  const newsItems = await readNews()

  return (
    <PublicSiteLayout>
    <main className="min-h-screen bg-slate-50/50">
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16 space-y-10">
        <div className="rounded-3xl bg-primary px-6 py-10 text-primary-foreground shadow-lg md:px-10">
          <h1 className="text-3xl font-bold tracking-tight text-primary-foreground">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-primary-foreground/80">{t("subtitle")}</p>
        </div>

        {newsItems.length > 0 ? (
          <NewsList
            items={newsItems}
            sortLabel={t("sortLabel")}
            newestLabel={t("sortNewest")}
            oldestLabel={t("sortOldest")}
          />
        ) : (
          <p className="text-sm text-slate-500">{t("empty")}</p>
        )}
      </div>
    </main>
    </PublicSiteLayout>
  )
}
