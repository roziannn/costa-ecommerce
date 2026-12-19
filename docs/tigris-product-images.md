# Tigris product image storage

The admin product editor uploads images directly to Tigris using short-lived S3-compatible presigned PUT URLs. The application server keeps the Tigris credentials private; the browser never receives the access key or secret.

## 1. Install the S3 SDK dependencies

The application uses the AWS SDK to create presigned URLs and delete objects. Install both packages:

```bash
pnpm add @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

Commit the updated `package.json` and `pnpm-lock.yaml` so local development, CI, and Vercel use the same dependencies.

## 2. Environment variables

Add these variables to `.env.local` and to each Vercel environment that should support product image uploads:

```dotenv
TIGRIS_ENDPOINT=https://fly.storage.tigris.dev
TIGRIS_REGION=auto 
TIGRIS_BUCKET=e-costa
TIGRIS_ACCESS_KEY_ID=your-access-key-id
TIGRIS_SECRET_ACCESS_KEY=your-secret-access-key
TIGRIS_PUBLIC_BASE_URL=https://e-costa.t3.storage.dev
```

- `TIGRIS_ENDPOINT` is the S3 API endpoint used by the server-side AWS SDK. Use `https://fly.storage.tigris.dev`.
- `TIGRIS_REGION` should be `auto`.
- `TIGRIS_BUCKET` must exactly match the bucket name in Tigris.
- `TIGRIS_ACCESS_KEY_ID` and `TIGRIS_SECRET_ACCESS_KEY` must be the matching pair from the same Tigris access key.
- `TIGRIS_PUBLIC_BASE_URL` is the public URL used by the browser to read stored images. It is separate from the S3 API endpoint and must not have a trailing slash. The example assumes the bucket's public URL is `https://e-costa.t3.storage.dev`; use the actual public URL/custom domain configured for your bucket.

Never expose credentials with a `NEXT_PUBLIC_` prefix or commit them to Git. If a key has been exposed, rotate it in Tigris and update both values together in local and deployed environment variables.

After changing `.env.local`, fully stop and restart the Next.js development server. After changing Vercel environment variables, redeploy the affected environment.

## 3. Create an access key with bucket permissions

Creating an access key is not enough by itself. The key must be granted permission to write to the target bucket.

1. Open the Tigris console and go to **Access Keys**.
2. Open the access key used by this application.
3. Select the **Bucket roles** tab.
4. Find the target bucket (for example, `e-costa`).
5. In **Permission level**, choose **Editor** for that bucket.
6. Click **Update** to save the role.

The Editor role grants the bucket-level read/write/delete access needed by the product image workflow. Do not enable **Admin access** or **All buckets access** just for this application when access to one bucket is sufficient. Leave unrelated buckets unchanged.

If upload returns `403 AccessDenied`, check this bucket role first. A newly created or rotated key may authenticate successfully but still lack permission for the bucket. Verify that the access key ID and secret are the matching pair, that the key has Editor access to the correct bucket, and restart the app after updating environment variables.

## 4. Bucket access and CORS

- Enable public read access for product image objects (or configure a public custom domain). Public read is for displaying images; it does not replace the access key's write permission.
- In the bucket settings, open **CORS and headers** and configure CORS rules for every browser origin that uploads images.
- For local development, allow `http://localhost:3000`.
- For deployment, allow the exact Vercel origin, for example `https://e-costa-staging.vercel.app`. Add the production domain separately if it also uploads images.
- Allowed methods: `GET`, `HEAD`, `PUT`, `POST`, `DELETE`.
- Allowed headers: `*` (or at minimum the request's `Content-Type` header).
- Expose headers: `ETag` is useful.
- Save/update the bucket settings after editing the rules.

The browser uploads the file with `PUT` and a `Content-Type` header, so the origin, `PUT` method, and that header must be allowed. A CORS/preflight failure is different from an authorization failure: CORS errors happen before the upload is accepted, while `403 AccessDenied` after a successful preflight usually points to missing bucket permissions or invalid credentials.

## 5. Image validation and storage layout

The application accepts JPG, PNG, WebP, and AVIF files, with an 8 MB per-file limit.

- `products/{productId}/thumbnail/{uuid}.{ext}` stores the primary thumbnail.
- `products/{productId}/gallery/{uuid}.{ext}` stores gallery images.
- Image URL, alt text, and order are stored in the existing `CORE_ProductImages` table. A sort order of `-1` identifies the thumbnail; gallery images use non-negative order values. No database migration is required.

## 6. Admin workflow

Create the product first. The create action then opens its edit page, where the thumbnail and gallery manager is available. Images can be uploaded, removed, reordered, and promoted from gallery to thumbnail.

## 7. Troubleshooting

| Error | What to check |
| --- | --- |
| Browser CORS / missing `Access-Control-Allow-Origin` | Bucket CORS origin exactly matches the browser origin; `PUT` and `Content-Type` are allowed; save the CORS configuration. |
| `403 SignatureDoesNotMatch` | Confirm the server uses the current code and `https://fly.storage.tigris.dev`; confirm SDK dependencies are installed; confirm `Content-Type` sent by the browser matches the one used when signing; confirm access key and secret are a matching pair. |
| `403 AccessDenied` | In **Access Keys → [key] → Bucket roles**, set the target bucket's Permission level to **Editor**, then click **Update**. Also verify the key belongs to the same Tigris organization as the bucket. |
| `NoSuchKey` when opening an upload URL directly | A presigned PUT URL is for uploading, not browsing. Opening it in the address bar sends GET; the object will not exist until a successful PUT completes. |

When debugging, inspect the failed `PUT` request in browser DevTools → Network → Response. Do not share full presigned URLs, query strings containing `X-Amz-Signature`, access keys, or secret keys.
