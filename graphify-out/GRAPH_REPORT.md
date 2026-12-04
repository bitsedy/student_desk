# Graph Report - Student_Guide_Desk  (2026-12-04)

## Corpus Check
- Corpus is ~23,104 words - fits in a single context window. You may not need a graph.

## Summary
- 266 nodes · 619 edges · 10 communities (9 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Timetable & Web Push
- Admin Desk & Uploads
- Admin Desk & Uploads
- Course Library & Viewer
- tsconfig.json
- Timetable & Web Push
- tsconfig.sw.json
- Timetable & Web Push
- PWA Icon Generator

## God Nodes (most connected - your core abstractions)
1. `useApp()` - 22 edges
2. `AppProvider()` - 19 edges
3. `compilerOptions` - 17 edges
4. `@netlify/functions` - 15 edges
5. `localDateISO()` - 15 edges
6. `lucide-react` - 13 edges
7. `react` - 13 edges
8. `AppShell()` - 11 edges
9. `compilerOptions` - 11 edges
10. `react-router-dom` - 10 edges

## Surprising Connections (you probably didn't know these)
- `ResourceViewerModalProps` --references--> `ResourceItem`  [EXTRACTED]
  src/components/library/ResourceViewerModal.tsx → shared/types.ts
- `AppContextValue` --references--> `ResourceItem`  [EXTRACTED]
  src/context/AppContext.tsx → shared/types.ts
- `ResourceViewerModalProps` --references--> `Course`  [EXTRACTED]
  src/components/library/ResourceViewerModal.tsx → shared/types.ts
- `AppContextValue` --references--> `CatalogData`  [EXTRACTED]
  src/context/AppContext.tsx → shared/types.ts
- `AppContextValue` --references--> `LeaderBranding`  [EXTRACTED]
  src/context/AppContext.tsx → shared/types.ts

## Import Cycles
- None detected.

## Communities (10 total, 1 thin omitted)

### Community 0 - "Timetable & Web Push"
Cohesion: 0.05
Nodes (51): dependencies, lucide-react@^1.87.0, @netlify/blobs@^11.1.12, @netlify/functions@^6.1.2, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.7, workbox-expiration@^7.4.1 (+43 more)

### Community 1 - "Admin Desk & Uploads"
Cohesion: 0.11
Nodes (40): lucide-react, react, react-router-dom, App(), BrandMark(), BrandMarkProps, InitiativeModal(), LeaderAttributionCard() (+32 more)

### Community 2 - "Admin Desk & Uploads"
Cohesion: 0.09
Nodes (32): config, config, config, DriveFileEntry, config, VALID_CATEGORIES, BRANDING_EXTENSIONS, config (+24 more)

### Community 3 - "Course Library & Viewer"
Cohesion: 0.12
Nodes (36): AccentKey, CatalogData, Course, ExamDate, LeaderBranding, PushReminderSlot, ResourceItem, ResourceSource (+28 more)

### Community 4 - "tsconfig.json"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+11 more)

### Community 5 - "Timetable & Web Push"
Cohesion: 0.25
Nodes (14): blocksToReminders(), getPushConfig(), isIOSDevice(), isStandaloneMode(), sendTestReminderNotification(), subscribeDeviceToPush(), supportsPushNotifications(), syncPushRemindersIfSubscribed() (+6 more)

### Community 6 - "tsconfig.sw.json"
Cohesion: 0.15
Nodes (12): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleResolution, noEmit, skipLibCheck (+4 more)

### Community 7 - "Timetable & Web Push"
Cohesion: 0.24
Nodes (7): getPushStore(), config, config, config, web-push@^4.0.0, web-push, PushSubscriptionRecord

### Community 8 - "PWA Icon Generator"
Cohesion: 0.25
Nodes (7): crc32(), CRC_TABLE, drawIcon(), encodePng(), insideRoundedRect(), makeChunk(), outDir

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@netlify/functions` connect `Admin Desk & Uploads` to `Timetable & Web Push`, `Timetable & Web Push`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `Timetable & Web Push` be split into smaller, more focused modules?**
  _Cohesion score 0.05380852550663871 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin Desk & Uploads` to `Timetable & Web Push`, `Course Library & Viewer`, `Timetable & Web Push`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `Admin Desk & Uploads` be split into smaller, more focused modules?**
  _Cohesion score 0.10784313725490197 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Admin Desk & Uploads` to `Timetable & Web Push`, `Course Library & Viewer`, `Timetable & Web Push`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `Admin Desk & Uploads` be split into smaller, more focused modules?**
  _Cohesion score 0.08687943262411348 - nodes in this community are weakly interconnected._
- **Should `Course Library & Viewer` be split into smaller, more focused modules?**
  _Cohesion score 0.12051282051282051 - nodes in this community are weakly interconnected._