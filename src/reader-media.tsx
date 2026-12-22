import { Star } from 'lucide-react';
import type { CSSProperties } from 'react';
import { readFeedback } from './annotations.ts';
import {
  equationClasses,
  feedbackClasses,
  imageClasses,
} from './block-classes.ts';
import { loadsEmbedByDefault, parseEmbed } from './embed-url.ts';
import { imageFigure, readImageLayout } from './image-layout.ts';
import { rowAround, rowPlace } from './image-row-math.ts';
import { imageSize, imageSource, pendingImageSource } from './image-source.ts';
import { StaticCheckbox } from './reader-checkbox.tsx';
import { EmbedOnRequest } from './reader-embed.tsx';
import { StaticEmbed } from './reader-embed-static.tsx';
import { type ReaderNode, stringOf } from './reader-json.ts';
import type { Render } from './reader-scope.ts';
import { editorTheme } from './theme.ts';

function savedLayout(image: ReaderNode) {
  const { displayWidth, align, link, row, rowShare } = image;
  return readImageLayout({ displayWidth, align, link, row, rowShare });
}

/** The place of an image in its row, from what is saved. */
function readerRowPlace(node: ReaderNode, parent: ReaderNode) {
  const blocks = parent.children ?? [];
  const imageAt = (index: number) =>
    blocks[index]?.type === 'image' ? blocks[index] : null;
  const row = rowAround(node, {
    before: (image) => imageAt(blocks.indexOf(image) - 1),
    after: (image) => imageAt(blocks.indexOf(image) + 1),
    isBeside: (image) => image.row === true,
  });
  return rowPlace(
    row.map((image) => ({
      ...imageSize(image.width, image.height),
      ...savedLayout(image),
    })),
    row.indexOf(node)
  );
}

/**
 * `width` and `height` let the browser keep the space before the file loads.
 * Without a usable address the description and the caption are still shown.
 */
export const renderImage: Render = ({ node, parent, children, scope }) => {
  const saved = stringOf(node.src);
  const src = saved === pendingImageSource ? null : imageSource(saved);
  const alt = stringOf(node.altText);
  if (!src)
    return alt || children ? (
      <>
        {alt ? <p className={editorTheme.paragraph}>{alt}</p> : null}
        {children}
      </>
    ) : null;
  const size = imageSize(node.width, node.height);
  const layout = savedLayout(node);
  const { attributes, style } = imageFigure(
    { ...layout, ...size },
    readerRowPlace(node, parent)
  );
  const { lightbox: Lightbox } = scope.options;
  const picture = (
    <img
      src={src}
      alt={alt}
      {...size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={imageClasses.img}
    />
  );
  return (
    <figure
      className={imageClasses.figure}
      {...attributes}
      style={style as CSSProperties}
    >
      <div className={imageClasses.frame}>
        {layout.link ? (
          <a
            href={layout.link}
            rel="noopener noreferrer"
            aria-label={alt ? undefined : layout.link}
            className={imageClasses.link}
          >
            {picture}
          </a>
        ) : Lightbox && scope.interactive ? (
          <Lightbox alt={alt} labels={scope.messages.image}>
            {picture}
          </Lightbox>
        ) : (
          picture
        )}
      </div>
      {children ? (
        <figcaption className={imageClasses.caption}>{children}</figcaption>
      ) : null}
    </figure>
  );
};

export const renderEmbed: Render = ({ node, scope }) => {
  const source = parseEmbed(stringOf(node.url));
  if (!source)
    return <p className={editorTheme.paragraph}>{stringOf(node.url)}</p>;
  const { embeds = false } = scope.options;
  const byDefault = loadsEmbedByDefault(source);
  return (
    <figure>
      {embeds && !byDefault && scope.interactive ? (
        <EmbedOnRequest
          source={source}
          loadLabel={scope.messages.writing.load}
        />
      ) : (
        <StaticEmbed source={source} preview={embeds && byDefault} />
      )}
    </figure>
  );
};

export const renderEquation: Render = ({ node, scope }) => {
  const latex = stringOf(node.latex);
  if (!latex.trim()) return null;
  const inline = node.inline === true;
  const { math } = scope.options;
  const drawn = math?.(latex, inline) ?? null;
  const formula = (
    <span
      className={equationClasses.source}
      data-invalid={math && drawn === null ? 'true' : undefined}
    >
      {drawn ?? latex}
    </span>
  );
  if (inline) return <span className={equationClasses.inline}>{formula}</span>;
  return (
    <div>
      <span className={equationClasses.block}>{formula}</span>
    </div>
  );
};

export const renderFeedback: Render = ({ node, scope }) => {
  const data = readFeedback(node.feedback);
  if (!data) return null;
  return (
    <figure>
      <div className={feedbackClasses.box}>
        <div className={feedbackClasses.header}>
          <span className={feedbackClasses.text}>{data.text}</span>
        </div>
        {data.kind === 'poll' ? (
          data.options.map((label) => (
            <StaticCheckbox key={label} checked={data.selected.includes(label)}>
              <span data-slot="label" className="label wrap-anywhere">
                {label}
              </span>
            </StaticCheckbox>
          ))
        ) : (
          <div
            role="img"
            aria-label={`${scope.messages.writing.rating} ${data.rating}/5`}
            className={feedbackClasses.stars}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <span
                key={value}
                aria-disabled="true"
                className="button button--icon-only button--sm button--ghost"
              >
                <Star
                  className={
                    data.rating >= value
                      ? feedbackClasses.starFilled
                      : feedbackClasses.star
                  }
                />
              </span>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
};
