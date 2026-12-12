import { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { useTranslation } from 'react-i18next';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Slide, TimelineData } from '@/lib/timeline';
import { cn } from '@/lib/utils';
import { Hint } from '@/components/hint';

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener');
  }
  if (node.tagName === 'IMG') node.setAttribute('loading', 'lazy');
});

const youtubeId = (url: string) => /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/.exec(url)?.[1];

const clanPage = (id: number) => `https://forum.minecraft-galaxy.ru/claninfo/${id}`;
const clanIcon = (name: string) => `https://forum.minecraft-galaxy.ru/clans-ico/${encodeURIComponent(name)}.png`;

export function EventCard({ slide, groups }: { slide: Slide; groups: TimelineData['groups'] }) {
  const { t, i18n } = useTranslation();
  const html = useMemo(() => DOMPurify.sanitize((slide.text ?? '').replace(/\n/g, '<br>')), [slide]);
  const { src, alt, caption, credit } = slide.media ?? {};
  const video = src && youtubeId(src);

  const format = new Intl.DateTimeFormat(i18n.resolvedLanguage, { day: 'numeric', month: 'long', year: 'numeric' });
  const date = (iso: string) => format.format(new Date(`${iso}T00:00`));
  const dates = 'date' in slide && [slide.date, slide.end].flatMap((iso) => (iso ? [date(iso)] : [])).join(' — ');

  return (
    <article className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:h-full md:min-h-0 md:flex-row md:p-6">
      {src && (
        <figure className="order-last flex flex-col md:[container-type:size] md:order-first md:min-h-0 md:w-1/2">
          {/* The box is as wide as the picture itself, so that the caption stays at its edge on any screen. */}
          <div className={cn('m-auto flex max-w-full flex-col gap-1', video ? 'w-full' : 'w-fit')}>
            {video ? (
              <iframe
                className="aspect-video w-full border"
                src={`https://www.youtube-nocookie.com/embed/${video}`}
                title={slide.title}
                allow="fullscreen; encrypted-media; picture-in-picture"
              />
            ) : (
              <img
                src={src}
                alt={alt ?? slide.title}
                className="max-h-[45svh] max-w-full self-center md:max-h-[calc(100cqh-1.5rem)] md:max-w-[100cqw]"
              />
            )}
            <figcaption className="text-right text-xs text-muted-foreground">
              {[caption, credit].filter(Boolean).join(' · ')}
              {!video && (
                <>
                  {(caption || credit) && ' · '}
                  <a href={src} target="_blank" rel="noopener" className="underline underline-offset-4">
                    {t('card.source')}
                  </a>
                </>
              )}
            </figcaption>
          </div>
        </figure>
      )}
      <ScrollArea className="min-w-0 flex-1 md:min-h-0">
        <div className="flex min-h-full flex-col justify-center gap-3 md:pr-3">
          <header>
            {dates && (
              <p className="text-xs text-muted-foreground">
                {dates}
                {'group' in slide && ` · ${groups[slide.group].title}`}
              </p>
            )}
            <h2 className="text-2xl font-bold md:text-3xl">{slide.title}</h2>
          </header>
          {html && <div className="event-text text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />}
          {slide.url && (
            <a href={slide.url} target="_blank" rel="noopener" className="w-fit text-sm underline underline-offset-4">
              {t('card.more')}
            </a>
          )}
          {slide.clans?.map(({ title, list }) => (
            <section key={title} className="flex flex-col gap-2">
              <h3 className="text-sm font-bold">{title}</h3>
              <ul className="flex flex-wrap gap-2">
                {list.map(({ name, id }) => {
                  const icon = (
                    <img
                      src={clanIcon(name)}
                      alt={name}
                      loading="lazy"
                      className="h-[34px] w-[22px] bg-black/30 [image-rendering:pixelated]"
                    />
                  );
                  return (
                    <Hint key={name} label={name}>
                      <li>
                        {id ? (
                          <a href={clanPage(id)} target="_blank" rel="noopener">
                            {icon}
                          </a>
                        ) : (
                          icon
                        )}
                      </li>
                    </Hint>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </ScrollArea>
    </article>
  );
}
