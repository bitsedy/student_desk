# Graph Report - Student_Guide_Desk  (2026-12-06)

## Corpus Check
- 60 files · ~65,230 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .toml 1, .css 1)

## Summary
- 348 nodes · 861 edges · 11 communities (10 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin Desk & Uploads
- Timetable & Web Push
- Timetable & Web Push
- Course Library & Viewer
- Shared Models & Drive
- Admin Desk & Uploads
- tsconfig.json
- tsconfig.sw.json
- Timetable & Web Push
- doc-proxy.mts

## God Nodes (most connected - your core abstractions)
1. `useApp()` - 30 edges
2. `AppProvider()` - 19 edges
3. `@netlify/functions` - 18 edges
4. `compilerOptions` - 17 edges
5. `lucide-react` - 16 edges
6. `react` - 16 edges
7. `localDateISO()` - 15 edges
8. `AppShell()` - 14 edges
9. `ResourceCategory` - 12 edges
10. `react-router-dom` - 11 edges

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

## Communities (11 total, 1 thin omitted)

### Community 0 - "Admin Desk & Uploads"
Cohesion: 0.07
Nodes (45): config, config, config, config, DriveFileEntry, config, VALID_CATEGORIES, BRANDING_EXTENSIONS (+37 more)

### Community 1 - "Timetable & Web Push"
Cohesion: 0.08
Nodes (53): DEFAULT_BRANDING, DEFAULT_CATALOG, AccentKey, CatalogData, ExamDate, LeaderBranding, PushReminderSlot, ReviewItem (+45 more)

### Community 2 - "Timetable & Web Push"
Cohesion: 0.05
Nodes (53): dependencies, lucide-react@^1.87.0, @netlify/blobs@^11.1.12, @netlify/functions@^6.1.2, pdfjs-dist@^6.5.438, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.7 (+45 more)

### Community 3 - "Course Library & Viewer"
Cohesion: 0.12
Nodes (35): lucide-react, react, react-router-dom, Course, ResourceCategory, ResourceItem, UMAT_LEVELS, UMAT_SEMESTERS (+27 more)

### Community 4 - "Shared Models & Drive"
Cohesion: 0.08
Nodes (33): crc32(), CRC_TABLE, drawIcon(), encodePng(), insideRoundedRect(), makeChunk(), outDir, BLOCKED_DRIVE_IDS (+25 more)

### Community 5 - "Admin Desk & Uploads"
Cohesion: 0.14
Nodes (25): BrandLogoSvg(), BrandMark(), BrandMarkProps, LogoLoader(), LogoLoadingScreen(), InitiativeModal(), LeaderAttributionCard(), LeaderInitiativePill() (+17 more)

### Community 6 - "tsconfig.json"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+11 more)

### Community 7 - "tsconfig.sw.json"
Cohesion: 0.15
Nodes (12): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleResolution, noEmit, skipLibCheck (+4 more)

### Community 8 - "Timetable & Web Push"
Cohesion: 0.24
Nodes (7): getPushStore(), config, config, config, web-push@^4.0.0, web-push, PushSubscriptionRecord

### Community 9 - "doc-proxy.mts"
Cohesion: 0.33
Nodes (3): config, DocKind, KIND_SET

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@netlify/functions` connect `Admin Desk & Uploads` to `Timetable & Web Push`, `doc-proxy.mts`, `Timetable & Web Push`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `Admin Desk & Uploads` be split into smaller, more focused modules?**
  _Cohesion score 0.0701484895033282 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Course Library & Viewer` to `Timetable & Web Push`, `Timetable & Web Push`, `Admin Desk & Uploads`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `Timetable & Web Push` be split into smaller, more focused modules?**
  _Cohesion score 0.08182349503214495 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Course Library & Viewer` to `Timetable & Web Push`, `Timetable & Web Push`, `Admin Desk & Uploads`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `Timetable & Web Push` be split into smaller, more focused modules?**
  _Cohesion score 0.05194805194805195 - nodes in this community are weakly interconnected._
- **Should `Course Library & Viewer` be split into smaller, more focused modules?**
  _Cohesion score 0.11840888066604996 - nodes in this community are weakly interconnected._