# Lab Buddy — Distribution & Earning Plan

How Lab Buddy gets onto hosting marketplaces, and which ones pay the creator.
Terms change often; check each program's current terms before relying on them.
Last checked: October 2026.

---

## Marketplaces that pay open-source creators

| Platform | What you get | How it works | Fit for Lab Buddy |
| --- | --- | --- | --- |
| **Railway** | 25% of usage from your template, up to **50%** for open-source templates with active support | Publish a template; earn from every deploy, as cash or credits | Excellent. Best payout, easy one-click. |
| **PikaPods** | Around **20%** of the revenue from your app (older sources said 10–15%) | They host your Docker image as a managed app; you apply as the author | Excellent. Non-technical labs pay a few $/month and never touch a server. |
| **Elestio** | **10%** of revenue from your app | Managed hosting of open-source apps | Good |
| **DigitalOcean** | No published share for free 1-Click apps. **75%** for paid SaaS add-ons; license subscriptions are possible | Droplet 1-Click app (VM image) | Good for reach; earning only via a paid license or add-on |
| **Vultr** | Vultr says it doesn't take a revenue share from vendors; paid-app terms not confirmed | Marketplace app (VM image) | Good for reach; confirm paid-app terms in the vendor agreement |

### Other income sources
- **Referral links:** use your DigitalOcean/Vultr/other referral links in the
  README's deploy buttons and docs.
- **GitHub Sponsors / Open Collective:** many labs and universities can pay an
  invoice more easily than they can sign up for a subscription.
- **Paid hosting or support later:** "Lab Buddy Cloud" or setup help for
  institutes. Keep the app itself fully open source.

### Suggested order
1. **Docker image + `docker run`**: everything else is built on this.
2. **Railway template**: fastest to ship and the best payout.
3. **PikaPods + Elestio**: apply once there are some users and docs.
4. **DigitalOcean + Vultr 1-Click images**: for visibility and trust.
5. Self-hosting app stores (Coolify, Unraid, TrueNAS, Umbrel, YunoHost):
   community-maintained, no pay, but good reach.

---

## What each platform needs from us

The core stays the same: **one Docker image, one `/data` folder**. Each
platform only adds a thin wrapper.

### 1. Container platforms (Railway, PikaPods, Elestio, Render, Fly.io)
- Run the image as-is.
- Mount a volume at `/data`.
- HTTPS is handled by the platform.
- Some platforms don't allow lasting disk storage (e.g. DigitalOcean App
  Platform). There, set `DATABASE_URL` to a managed Postgres database. This is
  why the Postgres option matters.

### 2. VM marketplaces (DigitalOcean, Vultr)
These sell a ready-made virtual machine, so we ship a VM image built with
**Packer** (both platforms provide scripts and guides for this):
- Ubuntu LTS + Docker + Lab Buddy image + **Caddy** for automatic HTTPS.
- On first login, a short script asks for the domain name (optional) and
  admin email, then starts the app.
- Works on the IP address over HTTP until a domain is set.
- Unattended security updates turned on.
- A `labbuddy update` command that pulls the new image and restarts.

Caddy is the one extra part, and only in VM installs, because a bare VM has
nothing else to provide HTTPS.

### Requirements for the app itself
- Starts with **zero configuration** (all settings have safe defaults).
- Reads `PORT`, `DATABASE_URL`, `ALLOWED_HOSTS`/`APP_URL` from environment variables.
- Has a `/health` endpoint for platform health checks.
- Runs migrations on startup and backs up first.
- Small image (aim for under 300 MB) and low memory (runs on a 512 MB–1 GB machine).
- Builds for both `amd64` and `arm64` (Raspberry Pi, ARM cloud servers).
- Logs to stdout.

---

## Repo layout for deployment files

```
deploy/
  railway/       railway.json + template notes
  render/        render.yaml
  fly/           fly.toml
  digitalocean/  Packer template + first-boot script
  vultr/         Packer template + first-boot script
  compose/       docker-compose.yml (app + optional Caddy / Postgres)
```

---

## Sources
- Railway template kickbacks: https://docs.railway.com/reference/templates ,
  https://blog.railway.com/p/1M-open-source-kickbacks
- PikaPods: https://pikapods.com/
- Elestio: https://blog.elest.io/why-open-source/
- DigitalOcean vendors: https://marketplace.digitalocean.com/vendors/guidelines-resources ,
  https://www.digitalocean.com/blog/introducing-software-license-subscriptions-on-digitalocean-marketplace
- Vultr marketplace: https://docs.vultr.com/platform/marketplace/vendor-account ,
  https://blogs.vultr.com/Introducing-Vultr-Marketplace-One-Click-Setup-for-Popular-Apps-Stacks
