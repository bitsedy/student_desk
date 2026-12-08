# Graph Report - Student_Guide_Desk  (2026-12-08)

## Corpus Check
- 64 files · ~67,499 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .toml 1, .css 1)

## Summary
- 371 nodes · 1005 edges · 14 communities (13 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12

## God Nodes (most connected - your core abstractions)
1. `useApp()` - 30 edges
2. `cn()` - 26 edges
3. `react` - 19 edges
4. `AppProvider()` - 19 edges
5. `@netlify/functions` - 18 edges
6. `lucide-react` - 18 edges
7. `AppShell()` - 17 edges
8. `compilerOptions` - 17 edges
9. `SelectField()` - 16 edges
10. `DialogShell()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `AvailableSoonCardProps` --references--> `ResourceCategory`  [EXTRACTED]
  src/components/common/AvailableSoonCard.tsx → shared/types.ts
- `ContributePreset` --references--> `ResourceCategory`  [EXTRACTED]
  src/context/AppContext.tsx → shared/types.ts
- `AppContextValue` --references--> `ResourceItem`  [EXTRACTED]
  src/context/AppContext.tsx → shared/types.ts
- `parseDriveLinks()` --calls--> `buildInternalDocUrls()`  [EXTRACTED]
  scripts/sync-umat-drive.mjs → shared/drive.ts
- `parseDriveLinks()` --calls--> `detectProxyDocKind()`  [EXTRACTED]
  scripts/sync-umat-drive.mjs → shared/drive.ts

## Import Cycles
- None detected.

## Communities (14 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (58): config, config, config, config, DriveFileEntry, config, VALID_CATEGORIES, BRANDING_EXTENSIONS (+50 more)

### Community 1 - "Community 1"
Cohesion: 0.12
Nodes (42): lucide-react, react, react-router-dom, UMAT_LEVELS, UMAT_SEMESTERS, PROGRAM_BY_CODE, App(), AvailableSoonCard() (+34 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (46): DEFAULT_BRANDING, DEFAULT_CATALOG, CatalogData, ExamDate, LeaderBranding, PushReminderSlot, ReviewItem, StudentProgress (+38 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (35): crc32(), CRC_TABLE, drawIcon(), encodePng(), insideRoundedRect(), makeChunk(), outDir, BLOCKED_DRIVE_IDS (+27 more)

### Community 4 - "Community 4"
Cohesion: 0.15
Nodes (29): sonner, AccentKey, BrandLogoSvg(), BrandMark(), BrandMarkProps, LogoLoader(), LogoLoadingScreen(), EmblemImage() (+21 more)

### Community 5 - "Community 5"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+11 more)

### Community 6 - "Community 6"
Cohesion: 0.15
Nodes (17): devDependencies, tailwindcss@^4.3.5, @types/node@^26.6.11, @types/react@^19.3.3, @types/react-dom@^19.3.0, @types/web-push@^3.6.4, typescript@^5.9.3, name (+9 more)

### Community 7 - "Community 7"
Cohesion: 0.11
Nodes (18): dependencies, @base-ui/react@^1.9.0, clsx@^2.1.1, cmdk@^1.1.1, lucide-react@^1.87.0, @netlify/blobs@^11.1.12, @netlify/functions@^6.1.2, pdfjs-dist@^6.5.438 (+10 more)

### Community 8 - "Community 8"
Cohesion: 0.15
Nodes (12): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleResolution, noEmit, skipLibCheck (+4 more)

### Community 9 - "Community 9"
Cohesion: 0.18
Nodes (10): @netlify/vite-plugin@^3.1.0, @tailwindcss/vite@^4.3.5, vite@^8.4.1, vite-plugin-pwa@^2.0.0, @vitejs/plugin-react@^6.3.1, @netlify/vite-plugin, @tailwindcss/vite, vite (+2 more)

### Community 10 - "Community 10"
Cohesion: 0.20
Nodes (9): workbox-expiration@^7.4.1, workbox-precaching@^7.4.1, workbox-routing@^7.4.1, workbox-strategies@^7.4.1, workbox-expiration, workbox-precaching, workbox-routing, workbox-strategies (+1 more)

### Community 11 - "Community 11"
Cohesion: 0.33
Nodes (3): config, DocKind, KIND_SET

### Community 12 - "Community 12"
Cohesion: 0.33
Nodes (6): scripts, build, dev, generate:icons, preview, typecheck

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@netlify/functions` connect `Community 0` to `Community 11`, `Community 6`, `Community 7`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05379746835443038 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 1` to `Community 2`, `Community 4`, `Community 6`, `Community 7`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.12220205686630368 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Community 1` to `Community 4`, `Community 6`, `Community 7`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.09049773755656108 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.07317073170731707 - nodes in this community are weakly interconnected._