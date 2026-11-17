import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import {
  GetMoreDispatches,
  GetNewsBySlug,
  getBulletinPageData,
} from '@/features/bulletin/action/queries';
import { NewsWireTicker } from '@/features/bulletin/components/NewsWireTicker';
import { NewsArticleHero } from '@/features/bulletin/components/NewsArticleHero';
import { NewsArticleBody } from '@/features/bulletin/components/NewsArticleBody';
import { MoreDispatches } from '@/features/bulletin/components/MoreDispatches';
import { NewsDeskChannels } from '@/features/bulletin/components/NewsDeskChannels';
import { Masthead } from '@/components/layouts/Masthead';
import { mastheadDateline } from '@/utils/formatters';

interface ArticlePageProps {
  params: Promise<{
    slug: string[];
  }>;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug: slugParts } = await params;
  const { data } = await GetNewsBySlug(slugParts.join('/'));

  if (!data) {
    return { title: 'Dispatch Not Found | CIT Chronicle' };
  }

  const summary = (data.description || data.content || '').slice(0, 160);

  return {
    title: `${data.title} | CIT Chronicle`,
    description: summary,
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug: slugParts } = await params;
  const slug = slugParts.join('/');

  const { success, data: article } = await GetNewsBySlug(slug);
  if (!success || !article) notFound();

  const [{ news }, moreResult] = await Promise.all([
    getBulletinPageData({ newsLimit: 8 }),
    GetMoreDispatches({
      excludeId: article.id,
      contentTypeId: article.content_type_id,
      limit: 4,
    }),
  ]);

  const moreDispatches = moreResult.success ? moreResult.data : [];
  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      <NewsWireTicker news={news} />

      <Masthead
        title="The CIT Chronicle"
        tagline="Forging Technology & Innovation Since 1928"
        topLeft="News & Announcements"
        topCenter="Aklan State University - College of Industrial Technology"
        topRight="Bulletin Archive"
        left="Vol. XXXVI • Dispatch Folio 02"
        center="Official News & Announcements of the CIT"
        right={todayFormatted}
      />

      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-8">
        <Link
          href="/bulletin"
          className="inline-flex items-center gap-1.5 border-2 border-foreground bg-card px-2.5 py-1 font-teletype text-micro font-bold uppercase tracking-label-wider text-foreground transition-colors hover:bg-foreground hover:text-background"
        >
          <ChevronLeft className="h-3 w-3" />
          Back to the bulletin desk
        </Link>

        <NewsArticleHero article={article} />

        <div className="grid gap-6 lg:grid-cols-sidebar">
          {/* Dispatch copy */}
          <div className="flex min-w-0 flex-col gap-6">
            <NewsArticleBody article={article} />
          </div>

          {/* Desk rail */}
          <div className="flex min-w-0 flex-col gap-6">
            <MoreDispatches news={moreDispatches} />
            <NewsDeskChannels />
          </div>
        </div>
      </main>
    </div>
  );
}
