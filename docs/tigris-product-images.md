# Tigris product image storage

The admin product editor uploads images directly to Tigris using short-lived S3-compatible presigned PUT URLs. The application server keeps the Tigris credentials private; the browser never receives the access key or secret.

## Environment variables

Add these variables to `.env.local` and to each Vercel environment that should support product image uploads:

```dotenv
TIGRIS_ENDPOINT=https://t3.storage.dev
TIGRIS_REGION=auto
TIGRIS_BUCKET=your-bucket-name
TIGRIS_ACCESS_KEY_ID=your-access-key-id
TIGRIS_SECRET_ACCESS_KEY=your-secret-access-key
TIGRIS_PUBLIC_BASE_URL=https://your-public-image-domain
```

`TIGRIS_PUBLIC_BASE_URL` must be the public base URL that serves objects from the bucket, without a trailing slash. It may be the bucket's configured public URL or a custom domain.

## Bucket configuration

- Enable public read access for product image objects (or configure a public custom domain).
- Configure bucket CORS to allow your storefront/admin origins to issue `PUT` requests with the `Content-Type` header.
- Keep write/delete credentials private on the server. Never prefix the access key or secret with `NEXT_PUBLIC_`.
- Allow the image types JPG, PNG, WebP, and AVIF. The application enforces an 8 MB per-file limit.

## Image layout

- `products/{productId}/thumbnail/{uuid}.{ext}` stores the primary thumbnail.
- `products/{productId}/gallery/{uuid}.{ext}` stores gallery images.
- Image URL, alt text, and order are stored in the existing `CORE_ProductImages` table. A sort order of `-1` identifies the thumbnail; gallery images use non-negative order values. No database migration is required.

## Admin workflow

Create the product first. The create action then opens its edit page, where the thumbnail and gallery manager is available. Images can be uploaded, removed, reordered, and promoted from gallery to thumbnail.
