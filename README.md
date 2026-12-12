# Rickety Stools

A warm, editorial furniture storefront for **ricketystools.com**. Original AI-generated stool photography, a filterable collection, product details, a persistent bag, complimentary decorative frayed-rope choices, local demo profiles, and simulated order tracking.

**This is a parody/demo. Every price is $0. There is no payment integration, real account registration, sale, fulfillment, or shipment.** Checkout writes an imaginary order to the visitor’s browser only. The Bun production server accepts only GET and HEAD requests and rejects purchase submissions.

## Host on GitHub Pages

The storefront is a static site. The workflow at [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) uses Bun 1.4.4 to install dependencies from `bun.lock`, run the demo order tests, type-check, build, and publish **only `dist/`**. It runs on pushes to `main` and can also be started manually from the Actions tab. Action versions are pinned to commit hashes. No custom repository secrets, `.env` file, Bun web server, or Cloudflare Tunnel is needed by GitHub Pages.

1. Push this project, including `.github/workflows/deploy-pages.yml`, `bun.lock`, and `public/images/`, to your GitHub repository's `main` branch.
2. In **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. If the first run happened before Pages was enabled, rerun it from the Actions tab.
3. In **Settings → Pages → Custom domain**, set **ricketystools.com**. Configure this before changing DNS; the workflow does not set the domain in repository settings.
4. Once the workflow publishes successfully, replace the existing tunnel CNAME records in Cloudflare DNS: point `@` and `www` to **`<YOUR-GITHUB-USERNAME>.github.io`**, without the repository name. Cloudflare's root CNAME flattening supports `@`. Use DNS-only records during setup so GitHub can verify DNS and provision HTTPS.
5. Enable **Enforce HTTPS** in GitHub Pages once its certificate is ready. Verify both `https://ricketystools.com` and `https://www.ricketystools.com` before retiring the local storefront process or its tunnel routes. Keep your shared tunnel running for your other sites.

The current asset paths and Vite base `/` are configured for the custom domain. A temporary project URL such as `<YOUR-GITHUB-USERNAME>.github.io/<REPOSITORY>/` requires different base paths, so use the custom domain for this deployment. Cart data, demo profiles, and pretend orders remain local to the visitor's browser.

References: [Vite on GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages), [GitHub custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), and [Cloudflare CNAME flattening](https://developers.cloudflare.com/dns/cname-flattening/).

## Run with Bun

```sh
bun install
bun run dev
```

Vite serves development on port 5173 using Bun. For production:

```sh
bun run build
bun run start
```

The production Bun server listens on port 4174 at `http://localhost:4174`. Bun automatically loads the included `.env` file. For a fresh checkout, copy `.env.example` to `.env`. The only server environment variables are `PORT=4174` and `HOST=0.0.0.0` (listen on all interfaces). Hosting environment variables can override these values. `.env` is ignored by Git; `.env.example` is safe to commit. No API keys or payment credentials are required.

Put your HTTPS reverse proxy or Cloudflare Tunnel in front of this server. The helper below connects the domain to the existing Cloudflare Tunnel after authorization; the hosting process and tunnel must remain running.

### Connect the existing Cloudflare Tunnel from PowerShell

```powershell
.\scripts\connect-domain.ps1
```

This helper targets the existing tunnel `e8f0d8a3-af0d-4624-a4aa-fbe0e48b83d5`. On first use, complete Cloudflare's browser authorization and choose **ricketystools.com**. It temporarily saves and then restores the original `cert.pem`, keeps the new certificate separately as `cert-ricketystools.pem`, and verifies that it belongs to the correct DNS zone and the same account as the original certificate. It replaces the root and `www` web records with proxied CNAMEs to the tunnel, then reads both records back to verify them. It does not restart the shared tunnel or change its ingress configuration. Keep Bun and the existing tunnel running. The existing ingress configuration must include both hostnames on port 4174.

## Verify

```sh
bun test tests/store.test.ts
bunx playwright install chromium
# With bun run start running:
bunx playwright test
```

Browser checks exercise the full demo checkout with rope selection, quantities, local persistence, simulated tracking, profile creation, product filtering, image loading, mobile layout, and rejection of purchase requests.

## Images and local data

The expanded collection has twelve stool designs showing loose tenons, cracked sockets, failing bindings, and separating hardware, plus a hero photograph and a dedicated complimentary Frayed Rope photograph. The fourteen current images were created with the built-in imagegen tool and saved as optimized WebP files in `public/images/`. Original and earlier `-v2` photographs remain alongside the current `-rickety` images. The original prompts are preserved in [public/images/PROMPTS.md](public/images/PROMPTS.md), the first expansion is in [public/images/EXPANSION-PROMPTS.md](public/images/EXPANSION-PROMPTS.md), and the final loose-joinery direction is in [public/images/RICKETY-PROMPTS.md](public/images/RICKETY-PROMPTS.md). No paid image services are needed at runtime.

The Frayed Rope feature lets visitors choose natural fray, weathered fray, or no rope. That selection preselects the option in product details and on new quick-add bag items; existing bag choices remain intact. Each bag item can still be changed independently. Every finish costs $0.00 and remains part of the browser-only demo.

Profile names, cart choices, and up to 50 pretend orders live in the `rickety-stools-demo-v1` localStorage entry. They are shared by demo profiles in the same browser; profiles are display names, not authentication. The privacy dialog lets the visitor clear local demo data. Google Fonts is the only external page resource; system fonts remain as fallbacks.
