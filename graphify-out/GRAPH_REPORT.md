# Graph Report - Student_Guide_Desk  (2026-12-06)

## Corpus Check
- 58 files · ~64,122 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .toml 1, .css 1)

## Summary
- 327 nodes · 814 edges · 10 communities (9 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin Desk & Uploads
- Timetable & Web Push
- Timetable & Web Push
- Admin Desk & Uploads
- Shared Models & Drive
- tsconfig.json
- Timetable & Web Push
- tsconfig.sw.json
- PWA Icon Generator

## God Nodes (most connected - your core abstractions)
1. `useApp()` - 28 edges
2. `AppProvider()` - 19 edges
3. `@netlify/functions` - 17 edges
4. `compilerOptions` - 17 edges
5. `lucide-react` - 15 edges
6. `react` - 15 edges
7. `localDateISO()` - 15 edges
8. `AppShell()` - 14 edges
9. `ResourceCategory` - 12 edges
10. `react-router-dom` - 11 edges

## Surprising Connections (you probably didn't know these)
- `ContributePreset` --references--> `ResourceCategory`  [EXTRACTED]
  src/context/AppContext.tsx → shared/types.ts
- `AvailableSoonCardProps` --references--> `ResourceCategory`  [EXTRACTED]
  src/components/common/AvailableSoonCard.tsx → shared/types.ts
- `AppContextValue` --references--> `ResourceItem`  [EXTRACTED]
  src/context/AppContext.tsx → shared/types.ts
- `ResourceViewerModalProps` --references--> `ResourceItem`  [EXTRACTED]
  src/components/library/ResourceViewerModal.tsx → shared/types.ts
- `ResourceViewerModalProps` --references--> `Course`  [EXTRACTED]
  src/components/library/ResourceViewerModal.tsx → shared/types.ts

## Import Cycles
- None detected.

## Communities (10 total, 1 thin omitted)

### Community 0 - "Admin Desk & Uploads"
Cohesion: 0.06
Nodes (57): config, config, config, config, DriveFileEntry, config, VALID_CATEGORIES, BRANDING_EXTENSIONS (+49 more)

### Community 1 - "Timetable & Web Push"
Cohesion: 0.05
Nodes (51): dependencies, lucide-react@^1.87.0, @netlify/blobs@^11.1.12, @netlify/functions@^6.1.2, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.7, workbox-expiration@^7.4.1 (+43 more)

### Community 2 - "Timetable & Web Push"
Cohesion: 0.08
Nodes (49): DEFAULT_BRANDING, DEFAULT_CATALOG, CatalogData, ExamDate, LeaderBranding, PushReminderSlot, ReviewItem, StudentProgress (+41 more)

### Community 3 - "Admin Desk & Uploads"
Cohesion: 0.12
Nodes (38): lucide-react, react, react-router-dom, UMAT_LEVELS, UMAT_SEMESTERS, PROGRAM_BY_CODE, UMAT_PROGRAMS, UmatProgramInfo (+30 more)

### Community 4 - "Shared Models & Drive"
Cohesion: 0.13
Nodes (23): buildCatalog(), findOrCreateCourse(), byCat, byLevel, catalog, cleanSubjectTitle(), crawlDriveTree(), walk() (+15 more)

### Community 5 - "tsconfig.json"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+11 more)

### Community 6 - "Timetable & Web Push"
Cohesion: 0.25
Nodes (14): BrandLogoSvg(), BrandMark(), BrandMarkProps, LogoLoader(), LogoLoadingScreen(), InitiativeModal(), LeaderInitiativePill(), AppShell() (+6 more)

### Community 7 - "tsconfig.sw.json"
Cohesion: 0.15
Nodes (12): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleResolution, noEmit, skipLibCheck (+4 more)

### Community 8 - "PWA Icon Generator"
Cohesion: 0.29
Nodes (7): crc32(), CRC_TABLE, drawIcon(), encodePng(), insideRoundedRect(), makeChunk(), outDir

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@netlify/functions` connect `Admin Desk & Uploads` to `Timetable & Web Push`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `Admin Desk & Uploads` be split into smaller, more focused modules?**
  _Cohesion score 0.05648148148148148 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin Desk & Uploads` to `Timetable & Web Push`, `Timetable & Web Push`, `Timetable & Web Push`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `Timetable & Web Push` be split into smaller, more focused modules?**
  _Cohesion score 0.05380852550663871 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Admin Desk & Uploads` to `Timetable & Web Push`, `Timetable & Web Push`, `Timetable & Web Push`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `Timetable & Web Push` be split into smaller, more focused modules?**
  _Cohesion score 0.08455625436757512 - nodes in this community are weakly interconnected._
- **Should `Admin Desk & Uploads` be split into smaller, more focused modules?**
  _Cohesion score 0.12066365007541478 - nodes in this community are weakly interconnected._