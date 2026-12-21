import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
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
import { PageContainer } from '@/components/layouts/PageLayout';
import { BackLink } from '@/components/shared/BackLink';
import { mastheadDateline } from '@/utils/formatters';
import { unwrapQueryResult } from '@/types/action';

interface ArticlePageProps {
  params: Promise<{
    slug: string[];
  }>;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug: slugParts } = await params;
  const data = unwrapQueryResult(await GetNewsBySlug(slugParts.join('/')));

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

  const article = unwrapQueryResult(await GetNewsBySlug(slug));
  if (!article) notFound();

  const [{ news }, moreResult] = await Promise.all([
    getBulletinPageData({ newsLimit: 8 }),
    GetMoreDispatches({
      excludeId: article.id,
      contentTypeId: article.content_type_id ?? undefined,
      limit: 4,
    }),
  ]);

  const moreDispatches = unwrapQueryResult(moreResult);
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

      <PageContainer className="gap-6 py-6">
        <BackLink href="/bulletin">Back to the bulletin desk</BackLink>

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
      </PageContainer>
    </div>
  );
}
