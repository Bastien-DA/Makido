import { useEffect, useRef, useState } from 'react';

import type { Article, CartLine, FinalizeRequest, RequestedCustomization } from './cart';

import { ArticleCard } from './ArticleCard';
import { formatPrice, loadPendingOrder, pendingOrderKey } from './cart';

interface ArticlesResponse {
  articles: Article[];
}

const gatewayUrl =
  (import.meta.env.VITE_GATEWAY_URL as string | undefined) ??
  'http://localhost:3000';

export function Borne() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<null | string>(null);
  const [recovery] = useState(loadPendingOrder);
  const [cart, setCart] = useState<CartLine[]>(recovery.order?.cart ?? []);
  const [pending, setPending] = useState<FinalizeRequest | null>(recovery.order?.request ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<null | string>(recovery.error);
  const [reference, setReference] = useState<null | string>(null);
  const submittingRef = useRef(false);
  const totalCents = cart.reduce((total, item) => total + item.unitCents * item.quantity, 0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadArticles() {
      try {
        const response = await fetch(`${gatewayUrl}/articles?onlyAvailable=true`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Erreur HTTP ${response.status}`);
        const data = (await response.json()) as ArticlesResponse;
        setArticles(data.articles);
      } catch (fetchError) {
        if (controller.signal.aborted) return;
        setError(fetchError instanceof Error ? fetchError.message : 'Impossible de charger les articles.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadArticles();

    return () => {
      controller.abort();
    };
  }, []);

  function addToCart(article: Article, customizations: RequestedCustomization[], unitCents: number, customizationLabels: string[]) {
    setCart((current) => [
      ...current,
      { id: crypto.randomUUID(), articleId: article.id, name: article.name, quantity: 1, customizations, customizationLabels, unitCents },
    ]);
    setReference(null);
    setOrderError(null);
  }

  function changeQuantity(id: string, change: number) {
    setCart((current) =>
      current
        .map((item) => item.id === id ? { ...item, quantity: item.quantity + change } : item)
        .filter((item) => item.quantity > 0),
    );
    setOrderError(null);
  }

  async function finalize() {
    if (submittingRef.current || cart.length === 0) return;
    submittingRef.current = true;
    setSubmitting(true);
    setOrderError(null);

    try {
      const request = pending ?? {
        idempotencyKey: crypto.randomUUID(),
        items: cart.map(({ articleId, quantity, customizations }) => ({ articleId, quantity, customizations })),
        totalCents: String(totalCents),
      };
      sessionStorage.setItem(pendingOrderKey, JSON.stringify({ cart, request }));
      setPending(request);
      const response = await fetch(`${gatewayUrl}/command/finalize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      if (!response.ok) {
        if ([400, 404, 409].includes(response.status)) {
          sessionStorage.removeItem(pendingOrderKey);
          setPending(null);
        }
        throw new Error(`La commande n'a pas pu être finalisée (HTTP ${response.status}).`);
      }
      const result: unknown = await response.json();
      if (
        typeof result !== 'object' ||
        result === null ||
        !('shortReference' in result) ||
        typeof result.shortReference !== 'string' ||
        !result.shortReference
      ) {
        throw new Error('Réponse de finalisation invalide.');
      }
      sessionStorage.removeItem(pendingOrderKey);
      setReference(result.shortReference);
      setCart([]);
      setPending(null);
    } catch (finalizeError) {
      setOrderError(finalizeError instanceof Error ? finalizeError.message : 'Impossible de finaliser la commande.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const locked = submitting || pending !== null || recovery.error !== null;
  let finalizeLabel = 'Finaliser la commande';
  if (submitting) finalizeLabel = 'Finalisation...';
  else if (pending) finalizeLabel = 'Réessayer la finalisation';

  return (
    <>
      <h1>Borne de commande</h1>
      {loading && <p>Chargement du catalogue...</p>}
      {error && <p role="alert">Impossible de charger le catalogue : {error}</p>}
      {!loading && !error && articles.length === 0 && <p>Aucun article disponible.</p>}
      <div className="article-grid">
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} disabled={locked} onAdd={addToCart} />
        ))}
      </div>
      <section className="cart" aria-labelledby="cart-title">
        <h2 id="cart-title">Panier</h2>
        {cart.length === 0 ? <p>Votre panier est vide.</p> : (
          <>
            <ul>
              {cart.map((item) => (
                <li key={item.id}>
                  <span>
                    {item.name} × {item.quantity} — {formatPrice(item.unitCents * item.quantity)}
                    {item.customizationLabels.map((label) => <small className="cart-option" key={label}>{label}</small>)}
                  </span>
                  <button type="button" disabled={locked} aria-label={`Retirer un ${item.name}`} onClick={() => { changeQuantity(item.id, -1); }}>−</button>
                  <button type="button" disabled={locked} aria-label={`Ajouter un ${item.name}`} onClick={() => { changeQuantity(item.id, 1); }}>+</button>
                </li>
              ))}
            </ul>
            <p><strong>Total : {formatPrice(totalCents)}</strong></p>
            <button type="button" disabled={submitting} onClick={() => { void finalize(); }}>
              {finalizeLabel}
            </button>
          </>
        )}
        {pending && !submitting && <p>Le résultat est incertain. Réessayez sans modifier le panier.</p>}
        {orderError && <p role="alert">{orderError}</p>}
        {reference && <p role="status">Commande finalisée : numéro {reference}.</p>}
      </section>
    </>
  );
}
