## 11. Branding, trademarks and Store policy

- **Do not use the official Google Meet, Zoom or Microsoft Teams logos.** Use generic icons (camera, video, people) in soft colored tiles, as in the reference screenshots. Service names in text are fine (nominative use).
- Add this to the About page and the Store description: *"This app is an independent product and is not affiliated with, endorsed or sponsored by Google, Zoom Video Communications or Microsoft."*
- The app name must not contain "Zoom", "Teams" or "Meet" as a brand. Suggested names (check availability in Partner Center):
  - "Online Meetings for Desktop"
  - "Meetings Hub: Join & Schedule"
  - "One Click Meetings: Calendar Join"
- Use our own app icon (orange gradient camera tile, similar style, our own drawing).
- All background images/videos must be licensed by us.

---

## 12. Backend (Cloudflare Worker)

| Endpoint | Purpose |
|---|---|
| `GET /config.json` | Free limits, paywall frequency, feature flags, minimum app version |
| `GET /backgrounds/manifest.json` | Background library (assets on R2/CDN) |
| `GET /zoom/callback` | Zoom OAuth code → tokens (uses `ZOOM_CLIENT_SECRET` env). Stores tokens under a one-time handle for 60s, then redirects to the app loopback |
| `POST /zoom/token` | App exchanges the one-time handle for tokens |
| `POST /zoom/refresh` | Refresh Zoom token |
| `POST /zoom/deauth` | Zoom deauthorization webhook (required by Zoom Marketplace) |

No user data is stored server-side beyond the 60-second handle.

---

## 13. MSIX packaging and Store submission checklist

**Manifest capabilities:**
```xml
<Capabilities>
  <rescap:Capability Name="runFullTrust" />
  <Capability Name="internetClient" />
  <DeviceCapability Name="webcam" />
  <DeviceCapability Name="microphone" />
</Capabilities>
```
- **StartupTask** extension (`TaskId="OnlineMeetingsStartup"`, disabled by default; the user enables it in Settings).
- Identity Name, Publisher and PublisherDisplayName must exactly match Partner Center → **Bind Labs** → Product identity.
- Include `StoreBridge.exe` (self-contained .NET 8, win-x64 + win-arm64) inside the package.
- Build **x64 and arm64**.

**Partner Center:**
- [ ] Reserve the app name under the Bind Labs account
- [ ] Create the 3 add-ons (Section 8.1) with per-market prices; 1-week trial on yearly
- [ ] **Privacy policy URL** (required because of camera/mic, calendar data and OAuth). Host it on the bindlabs site.
- [ ] Age rating questionnaire (IARC)
- [ ] Notes for certification: explain webcam/mic use (in-app meetings), give a test meeting link, and explain that calendar sign-in is optional. Explain `runFullTrust` (Electron desktop app).
- [ ] Store listing: description, features, 4+ screenshots at 1920×1080 (Windows-styled), logo assets
- [ ] Submit to a **private flight** first to test real purchases

**External approvals (start in Phase 1, they take time):**
- [ ] Google OAuth consent screen verification (sensitive scopes)
- [ ] Zoom Marketplace app review
- [ ] Microsoft Entra publisher verification
