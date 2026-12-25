import { and, desc, eq } from "drizzle-orm";
import { MessageSquareText, Star } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/db/client";
import { orderItems, orderRatings, orders, stores } from "@/db/schema";
import { DEFAULT_STORE_SLUG } from "@/lib/auth/authorization";

export const dynamic = "force-dynamic";

export default async function CustomerReviewsPage() {
  const [store] = await db.select({ id: stores.id, name: stores.name }).from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active"))).limit(1);

  if (!store) return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">Store belum tersedia.</div>;

  const rows = await db.select({
    id: orderRatings.id,
    rating: orderRatings.rating,
    comment: orderRatings.comment,
    customerEmail: orderRatings.customerEmail,
    createdAt: orderRatings.createdAt,
    orderNumber: orders.orderNumber,
    orderId: orders.id,
    productName: orderItems.productNameSnapshot,
  }).from(orderRatings)
    .innerJoin(orders, and(eq(orders.id, orderRatings.orderId), eq(orders.storeId, store.id)))
    .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(eq(orderRatings.storeId, store.id))
    .orderBy(desc(orderRatings.createdAt));

  const uniqueReviews = Array.from(new Map(rows.map((row) => [row.id, row])).values());
  const average = uniqueReviews.length ? uniqueReviews.reduce((sum, row) => sum + Number(row.rating), 0) / uniqueReviews.length : 0;

  return <div className="space-y-6">
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-foreground">Ulasan pelanggan</h1>
      <p className="mt-1 text-sm text-muted-foreground">Rating dan komentar dari pelanggan setelah pesanan diterima.</p>
    </div>
    <section className="grid gap-3 sm:grid-cols-2">
      <Card>
        <CardHeader className="pb-2"><CardDescription>Total ulasan</CardDescription><CardTitle className="text-3xl tabular-nums">{uniqueReviews.length}</CardTitle></CardHeader>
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
          <span className="inline-flex w-fit items-center rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">{uniqueReviews.length} ulasan</span>
        </div>
      </CardHeader>
      {uniqueReviews.length ? (
        <CardContent className="grid gap-3 p-4 sm:p-5">
          {uniqueReviews.map((review) => (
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
    </Card>
  </div>;
}
