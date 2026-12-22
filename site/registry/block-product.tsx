'use client';

import { Button, SearchField } from '@heroui/react';
import {
  type BlockViewProps,
  defineBlock,
  useLocalizedText,
} from 'heroui-editor/extend';
import { ShoppingBag } from 'lucide-react';
import { useRef, useState } from 'react';

interface Product {
  id: number;
  title: string;
  price: number;
  image: string;
}

const words = {
  buy: { en: 'View product', 'zh-CN': '查看商品' },
  change: { en: 'Change product', 'zh-CN': '换一个商品' },
  failed: { en: 'Could not load products', 'zh-CN': '商品加载失败' },
  none: { en: 'No products found', 'zh-CN': '没有找到商品' },
  search: { en: 'Search products', 'zh-CN': '搜索商品' },
};

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
const price = (value: number) => usd.format(value);

/** A public demo shop. Point these two at your own API. */
async function findProducts(query: string, signal: AbortSignal) {
  const response = await fetch(
    `https://dummyjson.com/products/search?limit=5&q=${encodeURIComponent(query)}`,
    { signal }
  );
  if (!response.ok) throw new Error(`Products: ${response.status}`);
  const { products }: { products: (Product & { thumbnail: string })[] } =
    await response.json();
  return products.map(({ id, title, price, thumbnail }) => ({
    id,
    title,
    price,
    image: thumbnail,
  }));
}
const pageOf = ({ id }: Product) => `https://dummyjson.com/products/${id}`;

function ProductSearch({ pick }: { pick: (product: Product) => void }) {
  const text = useLocalizedText();
  const [found, setFound] = useState<Product[] | null>(null);
  const [hasFailed, setFailed] = useState(false);
  const request = useRef<AbortController>(null);
  const search = async (query: string) => {
    request.current?.abort();
    setFailed(false);
    if (!query.trim()) return setFound(null);
    request.current = new AbortController();
    const { signal } = request.current;
    try {
      const products = await findProducts(query, signal);
      if (!signal.aborted) setFound(products);
    } catch {
      if (!signal.aborted) setFailed(true);
    }
  };
  const message = hasFailed ? words.failed : found?.length === 0 && words.none;
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-separator bg-surface p-3 text-surface-foreground">
      <SearchField aria-label={text(words.search)} onChange={search}>
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder={text(words.search)} />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <div aria-live="polite">
        {message ? (
          <p className="px-2 pt-2 text-sm text-muted">{text(message)}</p>
        ) : null}
      </div>
      {found?.map((product) => (
        <Button
          key={product.id}
          fullWidth
          variant="ghost"
          onPress={() => pick(product)}
          className="h-auto justify-start gap-3 rounded-lg px-2 py-1.5"
        >
          <img src={product.image} alt="" className="size-9 object-contain" />
          <span className="min-w-0 flex-1 truncate text-start">
            {product.title}
          </span>
          <span className="text-muted tabular-nums">
            {price(product.price)}
          </span>
        </Button>
      ))}
    </div>
  );
}

function ProductView({ data, update, isEditable }: BlockViewProps<Product>) {
  const text = useLocalizedText();
  if (!data.id) return isEditable ? <ProductSearch pick={update} /> : null;
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-separator bg-surface p-4 text-surface-foreground">
      {data.image ? (
        <img
          src={data.image}
          alt=""
          className="size-20 rounded-lg bg-default object-contain"
        />
      ) : null}
      <div className="min-w-32 flex-1">
        <p className="font-medium">{data.title}</p>
        <p className="text-muted tabular-nums">{price(data.price)}</p>
      </div>
      {isEditable ? (
        <Button
          size="sm"
          variant="tertiary"
          onPress={() => update({ id: 0 })}
          className="pointer-coarse:min-h-11"
        >
          {text(words.change)}
        </Button>
      ) : (
        <a
          href={pageOf(data)}
          className="font-medium text-(--accent-text,var(--accent)) underline underline-offset-4"
        >
          {text(words.buy)}
        </a>
      )}
    </div>
  );
}

/** Search a shop, pick a product, and it stays in the document as a card. */
export const productCard = defineBlock({
  type: 'product-card',
  label: { en: 'Product card', 'zh-CN': '商品卡片' },
  icon: ShoppingBag,
  keywords: ['shop', 'price', '购买'],
  data: { id: 0, title: '', price: 0, image: '' },
  View: ProductView,
  toText: ({ title, price: amount }) => title && `${title} ${price(amount)}`,
  toHtml: ({ data }) => (
    <a href={pageOf(data)}>
      {data.title} {price(data.price)}
    </a>
  ),
});
