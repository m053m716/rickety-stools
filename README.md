# Rickety Stools

A warm, editorial furniture storefront for **ricketystools.com**. Original AI-generated stool photography, a filterable collection, product details, a persistent bag, complimentary decorative frayed-rope choices, local demo profiles, and simulated order tracking.

**This is a parody/demo. Every price is $0. There is no payment integration, real account registration, sale, fulfillment, or shipment.** Checkout writes an imaginary order to the visitor’s browser only. The Bun production server accepts only GET and HEAD requests and rejects purchase submissions.

## Host on GitHub Pages

The storefront is a static site. The workflow at [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) uses Bun 1.4.4 to install dependencies from `bun.lock`, run the demo order tests, type-check, build, and publish **only `dist/`**. It runs on pushes to `main` and can also be started manually from the Actions tab. Action versions are pinned to commit hashes. No custom repository secrets, `.env` file, Bun web server, or Cloudflare Tunnel is needed by GitHub Pages.

1. Push this project, including `.github/workflows/deploy-pages.yml`, `bun.lock`, and `public/images/`, to your GitHub repository's `main` branch.
2. In **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. If the first run happened before Pages was enabled, rerun it from the Actions tab.
3. In **Settings → Pages → Custom domain**, set **ricketystools.com**. Configure this before changing DNS; the workflow does not set the domain in repository settings.
4. Once the workflow publishes successfully, replace the old tunnel web records in Cloudflare DNS. Create four DNS-only `A` records for `@`, using `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, and `185.199.111.153`. Set `www` to a DNS-only CNAME targeting **`<YOUR-GITHUB-USERNAME>.github.io`**, without the repository name. These are GitHub's documented records for the root and www hostnames.
5. Enable **Enforce HTTPS** in GitHub Pages once its certificate is ready. Verify both `https://ricketystools.com` and `https://www.ricketystools.com` before retiring the local storefront process or its tunnel routes. Keep your shared tunnel running for your other sites.

The current asset paths and Vite base `/` are configured for the custom domain. A temporary project URL such as `<YOUR-GITHUB-USERNAME>.github.io/<REPOSITORY>/` requires different base paths, so use the custom domain for this deployment. Cart data, demo profiles, and pretend orders remain local to the visitor's browser.

SMS and social sharing use Open Graph and Twitter card tags in the generated HTML. Each build randomly chooses one of the twelve stool photos as the preview image, with an absolute HTTPS URL and descriptive alt text. Messaging apps can cache their previews, so the image is chosen per deployment rather than per message. The preview does not depend on running React or an image-generation service.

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

For optional local hosting, put your HTTPS reverse proxy or Cloudflare Tunnel in front of this server. Infrastructure identifiers and credentials belong in local configuration, outside tracked source files.

## Local configuration and privacy

The local `scripts/` folder is intentionally ignored and untracked. It contains optional infrastructure and image-processing utilities, including manifests with machine-specific paths, and is not required for installation, tests, builds, or GitHub Pages deployment. Local utilities remain on disk after being removed from Git tracking.

Environment files, Cloudflare credential folders, private keys, certificate bundles, and local infrastructure configuration are ignored. `.env.example` is the sanitized, tracked template. Keep actual API tokens, tunnel identifiers, and credentials in local environment/configuration files. Git ignore rules do not erase data from earlier commits.

## Verify

```sh
bun run test
bunx playwright install chromium
# With bun run start running:
bunx playwright test
```

Browser checks exercise the full demo checkout with rope selection, quantities, local persistence, simulated tracking, profile creation, product filtering, image loading, mobile layout, rejection of purchase requests, and the interactive room planner. Room checks cover visible hover glow, actual right-click hit detection, accumulated wobble, collapse/topple, reset, keyboard/touch controls, camera controls, and the fallback when WebGL is unavailable. Unit checks cover the animation's settling, condition thresholds, floor contact, exact restoration, and reduced motion.

## Interactive room planner

Below the complimentary Frayed Rope feature, a Three.js room planner places a stylized mockup of any inventory stool in a Pipe Loft, Sunroom, or Potting Shed. Each setting includes a pipe or timber beam for a decorative jute garland and hanging planter. Visitors can change the stool, rope finish, decorations, and material/outline view, orbit or zoom by touch/mouse or buttons, and add the selected stool and rope choice to the demo bag.

The planter hangs directly above the stool on a short overhead arm. Hovering the stool adds a subtle emissive glow and pointer cursor. With a single stool, right-click or **Give it a wobble** uses a short visual animation: extra-rickety stools collapse on the fourth nudge, regular stools topple on the sixth, and less-rickety stools topple on the ninth. **Reset** restores the model and camera; changing the scene or product options also restores the model.

When the bag contains stools, the room displays its actual styles and quantities instead of the single selection preview. Compatible stools form feet-on-seat towers of up to four levels, with smaller upper stools so their feet fit within the seat below. A tall back that obstructs the next seat starts another tower. The complete arrangement scales to fit the room, including the maximum 162-stool bag. Removing items, reloading, or clearing the bag updates the scene; an empty bag restores the selected stool preview. Geometry is merged by material and repeated styles use instancing.

Multiple stools use [Rapier rigid bodies](https://rapier.rs/docs/user_guides/javascript/rigid_bodies/), simplified seat/leg/back colliders, gravity, friction, and [breakable spherical support links](https://rapier.rs/docs/user_guides/javascript/joints/). A right-click raycast identifies the tower and applies an impulse at the top stool's nearest seat edge. **Give it a wobble** chooses a random edge on the highest stool. The linked bodies rock independently, transfer motion through the tower, and separate when their relative tilt exceeds the condition-dependent limit. This is a playful, approximate furniture simulation, not an engineering model or a mathematically verified chaotic system.

Physics advances at a fixed 120 Hz with at most six substeps per rendered frame. It pauses offscreen, sleeps after settling, and caps simulation time per nudge to avoid indefinite background work. Reduced-motion settings reduce impulses, increase damping, and shorten the active period. The physics engine loads only when a multi-stool bag is visible; if WebAssembly cannot initialize, the pile retains the simple wobble. Bun's CSP permits [`wasm-unsafe-eval`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src) for this local WebAssembly engine while continuing to block JavaScript evaluation and form submissions. Restart a running Bun server after updating its security header. GitHub Pages requires no server or external physics service.

The Three.js renderer loads when this section approaches the viewport. It renders in response to camera, option, hover, wobble, and size changes, pauses offscreen, and disposes its controls, event listeners, textures, geometries, and GPU resources on cleanup. It uses browser-generated geometry and textures with no model-hosting service. Browsers without WebGL retain the product choices and bag controls. The project remains a static GitHub Pages site.

## Images and local data

The expanded collection has eighteen stool designs, plus a hero photograph and a dedicated complimentary Frayed Rope photograph. Industrial, Mid-century, and Boho each include an extra-rickety option and a less-rickety option “for if you’re less sure.” The twenty current images were created with the built-in imagegen tool and saved as optimized WebP files in `public/images/`. Original and earlier `-v2` photographs remain alongside the current images. The original prompts are preserved in [public/images/PROMPTS.md](public/images/PROMPTS.md), the first expansion is in [public/images/EXPANSION-PROMPTS.md](public/images/EXPANSION-PROMPTS.md), the loose-joinery direction is in [public/images/RICKETY-PROMPTS.md](public/images/RICKETY-PROMPTS.md), and the six extra/less-rickety varieties are in [public/images/VARIETY-PROMPTS.md](public/images/VARIETY-PROMPTS.md). No paid image services are needed at runtime.

The Frayed Rope feature lets visitors choose natural fray, weathered fray, or no rope. That selection preselects the option in product details and on new quick-add bag items; existing bag choices remain intact. Each bag item can still be changed independently. Every finish costs $0.00 and remains part of the browser-only demo.

Profile names, cart choices, and up to 50 pretend orders live in the `rickety-stools-demo-v1` localStorage entry. They are shared by demo profiles in the same browser; profiles are display names, not authentication. The privacy dialog lets the visitor clear local demo data. Google Fonts is the only external page resource; system fonts remain as fallbacks.
