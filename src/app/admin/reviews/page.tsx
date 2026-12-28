import Link from "next/link";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { ChevronLeft, ChevronRight, MessageSquareText, Star } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/db/client";
import { orderItems, orderRatings, orders, stores } from "@/db/schema";
import { DEFAULT_STORE_SLUG, requireAnyStorePermission } from "@/lib/auth/authorization";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ page?: string }>;

export default async function CustomerReviewsPage({ searchParams }: { searchParams: SearchParams }) {\n  await requireAnyStorePermission(["reviews.read", "reviews.view"]);
  const [store] = await db.select({ id: stores.id, name: stores.name }).from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active"))).limit(1);

  if (!store) return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">Store belum tersedia.</div>;

  const params = await searchParams;
  const pageSize = 10;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const summaryRows = await db.select({
    total: count(),
    average: sql<number>`coalesce(avg((${orderRatings.rating})::numeric), 0)`,
  }).from(orderRatings)
    .innerJoin(orders, and(eq(orders.id, orderRatings.orderId), eq(orders.storeId, store.id)))
    .where(eq(orderRatings.storeId, store.id));

  const totalCount = summaryRows[0]?.total ?? 0;
  const average = Number(summaryRows[0]?.average ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);

  const reviews = await db.select({
    id: orderRatings.id,
    rating: orderRatings.rating,
    comment: orderRatings.comment,
    customerEmail: orderRatings.customerEmail,
    createdAt: orderRatings.createdAt,
    orderNumber: orders.orderNumber,
    productName: sql<string | null>`min(${orderItems.productNameSnapshot})`,
  }).from(orderRatings)
    .innerJoin(orders, and(eq(orders.id, orderRatings.orderId), eq(orders.storeId, store.id)))
    .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(eq(orderRatings.storeId, store.id))
    .groupBy(
      orderRatings.id,
      orderRatings.rating,
      orderRatings.comment,
      orderRatings.customerEmail,
      orderRatings.createdAt,
      orders.orderNumber,
    )
    .orderBy(desc(orderRatings.createdAt), desc(orderRatings.id))
    .limit(pageSize)
    .offset((currentPage - 1) * pageSize);

  const pageHref = (targetPage: number) => `/admin/reviews?page=${targetPage}`;
  const pageLinkClass = "inline-flex h-8 w-8 items-center justify-center rounded-md border border-input bg-background text-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground";
  const disabledClass = "pointer-events-none opacity-40";

  return <div className="space-y-6">
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-foreground">Ulasan pelanggan</h1>
      <p className="mt-1 text-sm text-muted-foreground">Rating dan komentar dari pelanggan setelah pesanan diterima.</p>
    </div>
    <section className="grid gap-3 sm:grid-cols-2">
      <Card>
        <CardHeader className="pb-2"><CardDescription>Total ulasan</CardDescription><CardTitle className="text-3xl tabular-nums">{totalCount}</CardTitle></CardHeader>
        <CardContent><p className="text-xs text-muted-foreground">Rating pesanan yang telah dikirim pelanggan</p></CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardDescription>Rata-rata rating</CardDescription><div className="flex items-center gap-2"><CardTitle className="text-3xl tabular-nums">{average.toFixed(1)}</CardTitle><div className="flex items-center gap-0.5 text-amber-500"><Star size={17} fill="currentColor"/><Star size={17} fill={average >= 2 ? "currentColor" : "none"}/><Star size={17} fill={average >= 3 ? "currentColor" : "none"}/><Star size={17} fill={average >= 4 ? "currentColor" : "none"}/><Star size={17} fill={average >= 5 ? "currentColor" : "none"}/></div></div></CardHeader>
        <CardContent><p className="text-xs text-muted-foreground">Dari seluruh rating yang masuk</p></CardContent>
      </Card>
    </section>
    <Card className="overflow-hidden rounded-xl border-border/80 shadow-sm">
      <CardHeader className="border-b border-border/70 bg-muted/20 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base">Semua ulasan</CardTitle>
            <CardDescription>Diurutkan dari yang terbaru</CardDescription>
          </div>
          <span className="inline-flex w-fit items-center rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">{totalCount} ulasan</span>
        </div>
      </CardHeader>
      {reviews.length ? (
        <CardContent className="grid gap-3 p-4 sm:p-5">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/20 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {[1,2,3,4,5].map((n) => <Star key={n} size={15} fill={n <= Number(review.rating) ? "currentColor" : "none"} className={n <= Number(review.rating) ? "" : "text-muted-foreground/30"}/>)}
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-foreground">{review.rating}/5</span>
                  </div>
                  <div className="space-y-1.5">
                    <p className="break-all text-sm font-semibold text-foreground">{review.customerEmail}</p>
                    <div className="rounded-lg bg-muted/35 px-3.5 py-3">
                      {review.comment ? <p className="whitespace-pre-wrap text-sm leading-6 text-foreground/85">{review.comment}</p> : <p className="text-sm italic text-muted-foreground">Pelanggan tidak menambahkan komentar.</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-muted-foreground">
                    <span className="rounded-md bg-muted/60 px-2.5 py-1">Pesanan {review.orderNumber}</span>
                    {review.productName && <span className="rounded-md bg-muted/60 px-2.5 py-1">{review.productName}</span>}
                    <span className="px-1">{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(review.createdAt)}</span>
                  </div>
                </div>
                <a href="/admin/orders" className="inline-flex h-9 w-fit shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  <MessageSquareText size={14}/> Lihat pesanan
                </a>
              </div>
            </article>
          ))}
        </CardContent>
      ) : (
        <CardContent className="px-6 py-16 text-center">
          <MessageSquareText size={28} className="mx-auto text-muted-foreground/50"/>
          <h3 className="mt-3 text-sm font-semibold">Belum ada ulasan pelanggan</h3>
          <p className="mt-1 text-xs text-muted-foreground">Rating yang dikirim setelah pesanan selesai akan muncul di sini.</p>
        </CardContent>
      )}
      <div className="flex flex-col gap-3 border-t border-border/70 bg-card px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-muted-foreground">
          Showing {totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, totalCount)} of {totalCount} records
        </span>
        <div className="flex items-center justify-end gap-2">
          <Link href={pageHref(Math.max(1, currentPage - 1))} aria-label="Previous page" title="Previous page" aria-disabled={currentPage === 1} tabIndex={currentPage === 1 ? -1 : 0} className={pageLinkClass + (currentPage === 1 ? " " + disabledClass : "")}>
            <ChevronLeft size={16}/>
          </Link>
          <span className="min-w-12 text-center text-xs tabular-nums text-muted-foreground">{currentPage} / {totalPages}</span>
          <Link href={pageHref(Math.min(totalPages, currentPage + 1))} aria-label="Next page" title="Next page" aria-disabled={currentPage === totalPages} tabIndex={currentPage === totalPages ? -1 : 0} className={pageLinkClass + (currentPage === totalPages ? " " + disabledClass : "")}>
            <ChevronRight size={16}/>
          </Link>
        </div>
      </div>
    </Card>
  </div>;
}
