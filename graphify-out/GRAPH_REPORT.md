# Graph Report - project  (2026-12-30)

## Corpus Check
- 417 files · ~215,886 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 28 file(s) not represented in the graph (top: .xml 10, .woff2 5, (none) 4)

## Summary
- 2691 nodes · 10784 edges · 95 communities (75 shown, 20 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c2473d21`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- referralRewards.test.ts
- i18n/index.ts
- t
- ManualBookingSheet.tsx
- UiGallery.tsx
- App.tsx
- admin/mock.ts
- services/types.ts
- referralStore.ts
- writeJson
- management/mock.ts
- reviews/mock.ts
- AdminPrimitives.tsx
- BusinessScreen.tsx
- react-router
- auth/mock.ts
- scenario.ts
- AdminService
- DataTable
- foundingStore.ts
- impl/api.ts
- server/package.json
- AdminAdmins.tsx
- DevPanel.tsx
- package.json
- releaseRuntime.ts
- models.ts
- server
- @nestjs/common
- notifications.ts
- bookingOperations.ts
- DatePicker.tsx
- staff-invitations/mock.ts
- booking.ts
- BusinessDetail
- AdminUsers.tsx
- dependencies
- ScheduleForm
- useHomeDiscovery.ts
- useBusinessDetail.ts
- booking/api.ts
- env.ts
- compilerOptions
- postgres
- react
- compilerOptions
- share.ts
- formatNumber
- SearchScreen.tsx
- t
- vite.config.ts
- StaffForm
- AuthService
- adminDataset.ts
- categoryPresentation.ts
- discoveryFilters.ts
- scripts
- Neighborhood
- store.ts
- AdminFormDrawer.tsx
- Markdown
- @nestjs/common
- ExampleInstrumentedTest.java
- SettlementRequestForm
- dependencies
- staff-invitations/api.ts
- otp.ts
- BottomNav.tsx
- BookingSummary.tsx
- Button.tsx
- FoundingCard.tsx
- JalaliDayStrip.tsx
- AdminAdmins.tsx
- bookingAvailability.test.ts
- scripts
- BusinessModeStatus
- ReferralService
- Campaign
- avatar.ts
- vercel.json
- MainActivity.java
- graphify
- sw.js
- migration.sql
- vite-env.d.ts

## God Nodes (most connected - your core abstractions)
1. `t()` - 384 edges
2. `react` - 135 edges
3. `cn()` - 111 edges
4. `formatNumber()` - 108 edges
5. `Button()` - 102 edges
6. `@tabler/icons-react` - 93 edges
7. `readJson()` - 92 edges
8. `writeJson()` - 92 edges
9. `useSession()` - 89 edges
10. `BusinessDetail` - 81 edges

## Surprising Connections (you probably didn't know these)
- `pay()` --calls--> `t()`  [EXTRACTED]
  src/screens/AppointmentsScreen.tsx → src/i18n/index.ts
- `ReferralOwner` --references--> `ReferralOwnerKind`  [EXTRACTED]
  src/mocks/referralStore.ts → src/types/models.ts
- `NotificationDefinition` --references--> `MessageKey`  [EXTRACTED]
  src/lib/notifications.ts → src/i18n/index.ts
- `seedEligibleBooking()` --calls--> `writeJson()`  [EXTRACTED]
  src/services/settlement/requests.test.ts → src/mocks/store.ts
- `openBusinessPanel()` --calls--> `loginPath()`  [EXTRACTED]
  src/screens/profile/ProfileScreen.tsx → src/lib/routes.ts

## Import Cycles
- None detected.

## Communities (95 total, 20 thin omitted)

### Community 0 - "referralRewards.test.ts"
Cohesion: 0.08
Nodes (42): commissionForAmount(), commissionForBooking(), dashboardIncome(), entry(), manualBookingEntry(), monthFormatter, monthKey(), paymentLedgerEntries() (+34 more)

### Community 1 - "i18n/index.ts"
Cohesion: 0.08
Nodes (39): Button(), Select(), focusOption(), handleListKeyDown(), handleOptionKeyDown(), handleSearchKeyDown(), SelectOption, SelectProps (+31 more)

### Community 2 - "t"
Cohesion: 0.09
Nodes (52): AdminFormDrawer(), submit(), AdminImageUpload(), choose(), AdminMoneyInput(), AdminPercentInput(), AdminSearchableSelect(), AdminSwitch() (+44 more)

### Community 3 - "ManualBookingSheet.tsx"
Cohesion: 0.10
Nodes (23): BottomSheet(), BottomSheetProps, BookingSheet(), changeDate(), changeServices(), changeStaff(), createBooking(), payDeposit() (+15 more)

### Community 4 - "UiGallery.tsx"
Cohesion: 0.04
Nodes (87): @tabler/icons-react, Avatar(), AvatarProps, initialText, sizes, BrandMark(), BrandMarkProps, BusinessCard() (+79 more)

### Community 5 - "App.tsx"
Cohesion: 0.09
Nodes (47): react-router, App(), AppShell(), screenContent(), BusinessRoute(), isAndroidWebView(), isBusinessDetailPath(), screenPath (+39 more)

### Community 6 - "admin/mock.ts"
Cohesion: 0.07
Nodes (45): eligibleSettlementRows(), settlementRowsTotal(), base, fallbackLocations(), readAdminLocations(), readAdminUsers(), seedProvinces, writeAdminCategories() (+37 more)

### Community 7 - "services/types.ts"
Cohesion: 0.06
Nodes (65): BusinessModeSelectProps, CategoryValues, FeedbackValues, UserFormValues, request(), AddBusinessCustomerInput, AdminAccount, AdminAccountInput (+57 more)

### Community 8 - "referralStore.ts"
Cohesion: 0.06
Nodes (71): validate(), paidDepositAmount(), nextBookingId(), codeFromRandom(), deterministicReferralCode(), EXCLUDED, hashSeed(), intInRange() (+63 more)

### Community 9 - "writeJson"
Cohesion: 0.09
Nodes (40): CampaignAccount, creationTime(), firstNCustomerIds(), key(), readBusinessDetailOverride(), readCustomBusinesses(), writeBusinessDetail(), writeCustomBusiness() (+32 more)

### Community 10 - "management/mock.ts"
Cohesion: 0.07
Nodes (48): SessionContextValue, cancellationPolicyForBusiness(), commissionRateForBusiness(), validateDepositConfiguration(), BookingActor, BusinessAccess, businessAccess(), businessBookings() (+40 more)

### Community 11 - "reviews/mock.ts"
Cohesion: 0.05
Nodes (56): invalidateReviewCache(), appendAdminActivity(), readAdminActivity(), readAdminBookings(), writeAdminBookingOverride(), fixtureShift(), mockBookingStatus(), rebaseBookingFixture() (+48 more)

### Community 12 - "AdminPrimitives.tsx"
Cohesion: 0.13
Nodes (20): AdminPageHeaderProps, AdminSparkline(), AdminState(), AdminTabs(), AdminToastContext, AdminToastInput, AdminToastItem, AdminTone (+12 more)

### Community 13 - "BusinessScreen.tsx"
Cohesion: 0.06
Nodes (52): AmenityTile(), AmenityTileProps, Dialog(), DialogProps, IconButton(), IconButtonProps, Size, sizeClass (+44 more)

### Community 14 - "react-router"
Cohesion: 0.07
Nodes (55): boxes(), normalize(), OtpCodeInput(), distribute(), focus(), onPaste(), OtpCodeInputProps, ReferralCodeField() (+47 more)

### Community 15 - "auth/mock.ts"
Cohesion: 0.09
Nodes (36): pickCustomer(), isValidPhone(), normalizePhone(), findMockAccountByPhone(), MockAccount, savedAccounts(), saveMockAccount(), seedAccounts (+28 more)

### Community 16 - "scenario.ts"
Cohesion: 0.06
Nodes (63): readAdminCategories(), readHomeBanner(), writeHomeBanner(), readScenario(), scenarioDelay(), ScenarioName, recordBusinessDecision(), adminReady() (+55 more)

### Community 17 - "AdminService"
Cohesion: 0.05
Nodes (12): ContentProps, AdminService, ContentService, FeedbackService, AdminSettlementOverview, Category, ContentPage, ContentSlug (+4 more)

### Community 18 - "DataTable"
Cohesion: 0.16
Nodes (34): AdminBadge(), AdminButton(), AdminPageHeader(), AdminState(), DataTable(), clearFilters(), openDetail(), patch() (+26 more)

### Community 19 - "foundingStore.ts"
Cohesion: 0.12
Nodes (28): businessStatus(), withinEntitlementLimit(), approvalOrderKey(), assignFoundingPlace(), backfillFoundingPlaces(), compareByApproval(), FOUNDING_DEFAULT_LIMIT, FoundingSettings (+20 more)

### Community 20 - "impl/api.ts"
Cohesion: 0.05
Nodes (43): AppointmentData, apiBookingService, apiBusinessService, apiBusinessModeService, apiCampaignService, apiContentService, apiDashboardService, result (+35 more)

### Community 21 - "server/package.json"
Cohesion: 0.10
Nodes (25): @types/node@22.19.17, typescript@5.9.3, @types/node, typescript, @nestjs/testing, prisma, supertest, tsx (+17 more)

### Community 22 - "AdminAdmins.tsx"
Cohesion: 0.09
Nodes (21): AdminDrawer(), AdminIconButton(), AdminToastProvider(), AdminFilter, exportRows(), DataTableProps, downloadCsv(), normalize() (+13 more)

### Community 23 - "DevPanel.tsx"
Cohesion: 0.08
Nodes (29): navigate(), openBusiness(), pathOrder(), DevPanel(), chooseRole(), chooseUser(), DevPanelProps, roleLabels (+21 more)

### Community 24 - "package.json"
Cohesion: 0.08
Nodes (35): config, uiRules, devDependencies, @capacitor/cli@^8.7.2, eslint@^10.17.0, @eslint/js@^10.0.1, eslint-plugin-react-hooks@^7.1.1, globals@^17.15.1 (+27 more)

### Community 25 - "releaseRuntime.ts"
Cohesion: 0.13
Nodes (18): dismissReleaseLocally(), readDismissedReleaseIds(), getReleaseRuntime(), readReleaseSimulation(), releaseSimulationEvent, simulationAllowed(), simulationModes, SimulationValue (+10 more)

### Community 26 - "models.ts"
Cohesion: 0.06
Nodes (30): SettlementHistoryListProps, AppointmentDatePreset, AppointmentFilterValues, bookings, categories, now, buildEntitlements(), isActive() (+22 more)

### Community 27 - "server"
Cohesion: 0.06
Nodes (35): DATABASE_URL, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, REDIS_URL, SESSION_SECRET, runs-on, steps (+27 more)

### Community 28 - "@nestjs/common"
Cohesion: 0.16
Nodes (3): HealthController, PrismaService, RedisService

### Community 29 - "notifications.ts"
Cohesion: 0.14
Nodes (26): useNotifications(), markAllRead(), reload(), setRead(), AnnouncementInput, BookingNotificationKind, changed(), listAllNotifications() (+18 more)

### Community 30 - "bookingOperations.ts"
Cohesion: 0.12
Nodes (22): balanceForService(), bookingItemsForServices(), calculateSlots(), DEFAULT_PAYMENT_HOLD_MINUTES, depositForService(), refundForBooking(), business, existing (+14 more)

### Community 31 - "DatePicker.tsx"
Cohesion: 0.13
Nodes (32): CalendarPanel(), CalendarPanelProps, DatePicker(), selectDay(), showMonth(), DatePickerProps, monthKeys, weekdayKeys (+24 more)

### Community 32 - "staff-invitations/mock.ts"
Cohesion: 0.09
Nodes (38): invalidateBusinessCache(), futureModeBookings(), getBusinessModeStatus(), isBusinessVisible(), invalidateHomeCache(), key(), readBusinessMode(), writeBusinessMode() (+30 more)

### Community 33 - "booking.ts"
Cohesion: 0.14
Nodes (26): bookingConflicts(), bookingIsActive(), bookingServiceIds(), businessRules(), calculateDay(), Candidate, capableStaffForServices(), checkoutIsHeld() (+18 more)

### Community 34 - "BusinessDetail"
Cohesion: 0.06
Nodes (23): BusinessGalleryProps, ManagementPanelProps, useBusinessManagement(), NotificationSnapshot, finance, BookingNotificationInput, BusinessStatusNotificationInput, NotificationItem (+15 more)

### Community 35 - "AdminUsers.tsx"
Cohesion: 0.21
Nodes (19): AdminAvatar(), bookingCustomerName(), bookingStatusLabel(), statusMessages, tehranDateTimeToIso(), AdminBookings(), BookingDetail(), BookingEditor() (+11 more)

### Community 36 - "dependencies"
Cohesion: 0.08
Nodes (22): dependencies, @capacitor/android@^8.7.2, @capacitor/app@^8.1.3, clsx@2.1.1, @fontsource-variable/vazirmatn@^5.3.1, @radix-ui/react-dialog@^1.3.6, @radix-ui/react-popover@^1.4.1, @radix-ui/react-toast@^1.3.6 (+14 more)

### Community 37 - "ScheduleForm"
Cohesion: 0.29
Nodes (9): breaksForScope(), daysForScope(), firstFreeBreak(), rulesForScope(), ScheduleForm(), addBreak(), changeScope(), save() (+1 more)

### Community 38 - "useHomeDiscovery.ts"
Cohesion: 0.20
Nodes (16): MapPoint, HomeDiscoveryData, TodayFreeSlot, useHomeDiscovery(), nextActiveBooking(), readRecentlyViewedBusinessIds(), readRecords(), rebookBusinessIds() (+8 more)

### Community 39 - "useBusinessDetail.ts"
Cohesion: 0.16
Nodes (17): createResource(), isThenable(), MaybePromise, Resource, useResource(), cache, useBusinessDetail(), cache (+9 more)

### Community 40 - "booking/api.ts"
Cohesion: 0.18
Nodes (7): mutation(), BookingService, CreateBookingInput, SlotRequest, BookingAvailability, CancellationResult, PaymentResult

### Community 41 - "env.ts"
Cohesion: 0.12
Nodes (10): [dirA, dirB], SCREEN_BUTTON, child, graph, localBin, root, AppEnv, loadEnv() (+2 more)

### Community 42 - "compilerOptions"
Cohesion: 0.09
Nodes (20): compilerOptions, declaration, noEmit, extends, compilerOptions, emitDecoratorMetadata, esModuleInterop, experimentalDecorators (+12 more)

### Community 43 - "postgres"
Cohesion: 0.11
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, environment (+12 more)

### Community 44 - "react"
Cohesion: 0.08
Nodes (62): react, Card(), CardProps, EmptyStateProps, InputProps, labelExamples, nonTextTypes, ListRow() (+54 more)

### Community 45 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowImportingTsExtensions, baseUrl, isolatedModules, jsx, lib, module, moduleResolution (+12 more)

### Community 46 - "share.ts"
Cohesion: 0.23
Nodes (9): @capacitor/share@^8.0.4, @capacitor/share, BusinessSharePayload, businessSharePayload(), businessShareUrl(), CapacitorSharePlugin, ShareResult, shareWithCapacitor() (+1 more)

### Community 47 - "formatNumber"
Cohesion: 0.08
Nodes (46): AdminDateRangePicker(), AdminDonutChart(), AdminStatCard(), AdminTrendChart(), path(), point(), AdminRowAction, adminDayKey() (+38 more)

### Community 48 - "SearchScreen.tsx"
Cohesion: 0.08
Nodes (28): Chip(), ChipProps, SearchField(), SearchFieldProps, Toast(), ToastAction, ToastContext, ToastContextValue (+20 more)

### Community 49 - "t"
Cohesion: 0.06
Nodes (40): NoResults(), NoResultsProps, notify(), changeStatus(), add(), copyCode(), shareCode(), ServicesForm() (+32 more)

### Community 50 - "vite.config.ts"
Cohesion: 0.16
Nodes (7): bazaarStoreConfig, StoreBuild, storeConfigs, myketStoreConfig, webStoreConfig, __dirname, __filename

### Community 51 - "StaffForm"
Cohesion: 0.20
Nodes (12): StaffForm(), cancel(), clearDetails(), closeDetails(), closeForm(), edit(), openDetails(), resend() (+4 more)

### Community 53 - "adminDataset.ts"
Cohesion: 0.16
Nodes (19): bookingStatus(), businessNames, categories, cityFor(), covers, dayFormat, dayKey(), firstNames (+11 more)

### Community 54 - "categoryPresentation.ts"
Cohesion: 0.24
Nodes (11): CategoryTileProps, categoryArtwork, categoryArtworkById, categoryDefaultImageUrl(), categoryTones, categoriesForDiscovery(), categoriesForHome(), categoriesForHomeGrid() (+3 more)

### Community 55 - "discoveryFilters.ts"
Cohesion: 0.16
Nodes (14): amenityKeys, clearDiscoveryFilterParams(), discoveryFilterParamKeys, discoveryFiltersToParams(), modeParam(), numberParam(), parseDiscoveryFilters(), CachedSearch (+6 more)

### Community 56 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, build, build:android, build:bazaar, build:myket, build:preview, cap:sync, cap:sync:bazaar (+6 more)

### Community 57 - "Neighborhood"
Cohesion: 0.24
Nodes (10): SearchFiltersSheetProps, AdminLocationStore, BusinessCarouselProps, DiscoverySectionProps, apiLocationService, AdminLocationData, LocationService, City (+2 more)

### Community 58 - "store.ts"
Cohesion: 0.04
Nodes (46): DistancePoint, haversineKm(), radians(), sortByDistance(), admin, customer, storage, values (+38 more)

### Community 59 - "AdminFormDrawer.tsx"
Cohesion: 0.11
Nodes (24): AdminDateField(), AdminField(), AdminFormDrawerProps, AdminGalleryUpload(), AdminConfirmDialog(), AdminDateRange, formatJalaliDate(), AdminFinance() (+16 more)

### Community 60 - "Markdown"
Cohesion: 0.31
Nodes (10): Inline(), Markdown(), MarkdownBlock, MarkdownInlineToken, parseMarkdown(), flush(), flushList(), flushParagraph() (+2 more)

### Community 61 - "@nestjs/common"
Cohesion: 0.24
Nodes (5): @nestjs/common, ApiExceptionFilter, defaultErrorCode(), AppModule, bootstrap()

### Community 63 - "SettlementRequestForm"
Cohesion: 0.36
Nodes (10): SettlementRequestForm(), submit(), formatCardNumber(), formatIban(), isValidCardNumber(), isValidIban(), maskDestination(), mod97() (+2 more)

### Community 64 - "dependencies"
Cohesion: 0.14
Nodes (14): ioredis, @nestjs/core, @nestjs/platform-express, @prisma/client, reflect-metadata, rxjs, dependencies, ioredis@^6.2.0 (+6 more)

### Community 66 - "otp.ts"
Cohesion: 0.27
Nodes (7): @capacitor/core@^8.7.2, @capawesome/capacitor-android-sms-retriever@^0.1.2, @capacitor/core, @capawesome/capacitor-android-sms-retriever, extractOtp(), requestSmsOtp(), requestWebOtp()

### Community 67 - "BottomNav.tsx"
Cohesion: 0.16
Nodes (13): BottomNav(), BottomNavProps, clampNavCenter(), createNavPath(), cubicBezier(), navEase, NavItem, navItemsPadding() (+5 more)

### Community 68 - "BookingSummary.tsx"
Cohesion: 0.36
Nodes (7): BookingSummaryProps, BusinessServiceListProps, ServiceSelectionCardsProps, DayCalculation, BookingSlot, Service, Staff

### Community 69 - "Button.tsx"
Cohesion: 0.21
Nodes (8): ButtonProps, Size, sizeClass, Variant, variantClass, ReleaseUpdateGate(), UpdateModal(), apiReleaseService

### Community 70 - "FoundingCard.tsx"
Cohesion: 0.38
Nodes (6): FoundingCard(), dismissBadge(), dismissFull(), readState(), stateKey(), writeState()

### Community 71 - "JalaliDayStrip.tsx"
Cohesion: 0.39
Nodes (7): JalaliDayStrip(), JalaliDayStripProps, legend, dateFromTehranDayKey(), formatJalaliWeekday(), formatJalaliFullDate(), BookingDay

### Community 72 - "AdminAdmins.tsx"
Cohesion: 0.09
Nodes (30): AdminStateProps, AdminColumn, AdminData, MessageKey, categoryImageUrl(), NotificationKind, accessMessages, AdminFormValues (+22 more)

### Community 73 - "bookingAvailability.test.ts"
Cohesion: 0.29
Nodes (6): bookingHorizonDays(), calculateAvailability(), at(), booking(), business, hour

### Community 74 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, prisma:generate, prisma:migrate, start, start:dev, test, typecheck

### Community 79 - "Campaign"
Cohesion: 0.38
Nodes (3): CampaignOffer, CampaignService, Campaign

### Community 80 - "avatar.ts"
Cohesion: 0.53
Nodes (4): AVATAR_GRADIENTS, avatarGradientFor(), avatarInitial(), identityHash()

### Community 83 - "vercel.json"
Cohesion: 0.50
Nodes (3): buildCommand, outputDirectory, rewrites

## Knowledge Gaps
- **1 isolated node(s):** `node`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 758 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `t()` connect `t` to `i18n/index.ts`, `t`, `ManualBookingSheet.tsx`, `UiGallery.tsx`, `App.tsx`, `referralStore.ts`, `management/mock.ts`, `AdminPrimitives.tsx`, `BusinessScreen.tsx`, `react-router`, `auth/mock.ts`, `DataTable`, `AdminAdmins.tsx`, `DevPanel.tsx`, `notifications.ts`, `DatePicker.tsx`, `AdminUsers.tsx`, `ScheduleForm`, `react`, `share.ts`, `formatNumber`, `SearchScreen.tsx`, `StaffForm`, `AdminFormDrawer.tsx`, `SettlementRequestForm`, `BookingSummary.tsx`, `Button.tsx`, `FoundingCard.tsx`, `JalaliDayStrip.tsx`, `AdminAdmins.tsx`?**
  _High betweenness centrality (0.154) - this node is a cross-community bridge._
- **What connects `node` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `referralRewards.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `i18n/index.ts`, `t`, `ManualBookingSheet.tsx`, `UiGallery.tsx`, `App.tsx`, `AdminPrimitives.tsx`, `BusinessScreen.tsx`, `react-router`, `DataTable`, `impl/api.ts`, `AdminAdmins.tsx`, `DevPanel.tsx`, `package.json`, `notifications.ts`, `DatePicker.tsx`, `BusinessDetail`, `AdminUsers.tsx`, `dependencies`, `useHomeDiscovery.ts`, `useBusinessDetail.ts`, `formatNumber`, `SearchScreen.tsx`, `t`, `Neighborhood`, `AdminFormDrawer.tsx`, `Markdown`, `BottomNav.tsx`, `Button.tsx`, `JalaliDayStrip.tsx`, `AdminAdmins.tsx`, `AdminTable.tsx`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `i18n/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08235294117647059 - nodes in this community are weakly interconnected._
- **Why does `@tabler/icons-react` connect `UiGallery.tsx` to `i18n/index.ts`, `t`, `ManualBookingSheet.tsx`, `App.tsx`, `AdminPrimitives.tsx`, `BusinessScreen.tsx`, `react-router`, `DataTable`, `AdminAdmins.tsx`, `DevPanel.tsx`, `package.json`, `DatePicker.tsx`, `AdminUsers.tsx`, `dependencies`, `react`, `formatNumber`, `SearchScreen.tsx`, `AdminFormDrawer.tsx`, `BottomNav.tsx`, `AdminAdmins.tsx`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `t` be split into smaller, more focused modules?**
  _Cohesion score 0.09062980030721966 - nodes in this community are weakly interconnected._