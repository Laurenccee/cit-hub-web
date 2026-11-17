import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import type { EventItem } from "../types";

function EventDescription({ event }: { event: EventItem }) {
  if (event.content) {
    return <div dangerouslySetInnerHTML={{ __html: event.content }} />;
  }
  if (event.description) {
    return <p className="whitespace-pre-wrap">{event.description}</p>;
  }
  return (
    <p className="font-press-serif italic text-muted-foreground">
      No description has been filed for this event yet.
    </p>
  );
}

export function EventAboutCard({ event }: { event: EventItem }) {
  return (
    <Card className="gap-0 py-0">
      <PanelHeader title="About this Event" subtitle="The full dispatch" />
      <CardContent className="px-4 py-4">
        <div className="max-w-none font-press-serif text-sm leading-relaxed text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-foreground [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mt-6 [&_h2]:border-b-2 [&_h2]:border-foreground [&_h2]:pb-1 [&_h2]:font-grotesque [&_h2]:text-xl [&_h2]:font-bold [&_h2]:uppercase [&_h2]:tracking-wide [&_h2]:text-foreground [&_h3]:mt-4 [&_h3]:font-grotesque [&_h3]:text-base [&_h3]:font-bold [&_h3]:uppercase [&_h3]:tracking-wide [&_h3]:text-foreground [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_strong]:font-bold [&_strong]:text-foreground [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6">
          <EventDescription event={event} />
        </div>
      </CardContent>
    </Card>
  );
}
