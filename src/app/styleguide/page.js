import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

/*
 * Visual design language for Bay Area Art Listings.
 * Every example here mirrors classes used in real components — when a component
 * changes its styling deliberately, update the matching example (see CLAUDE.md).
 */

const SECTIONS = [
    ['principles', 'Principles'],
    ['color', 'Color'],
    ['typography', 'Typography'],
    ['badges', 'Status Badges'],
    ['indicators', 'Indicators & Icons'],
    ['chips', 'Filter Chips'],
    ['segmented', 'Segmented Controls'],
    ['inputs', 'Inputs'],
    ['buttons', 'Buttons & Links'],
    ['listing', 'Listing Anatomy'],
    ['events', 'Events List'],
    ['states', 'Loading & Empty'],
    ['surfaces', 'Surfaces & Panels'],
];

function Section({ id, title, source, children }) {
    return (
        <section id={id} className="mb-14 scroll-mt-6">
            <div className="flex items-baseline justify-between gap-4 mb-4 pb-2 border-b border-gray-100">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400">{title}</h2>
                {source && <code className="text-[11px] text-gray-400 font-mono truncate">{source}</code>}
            </div>
            {children}
        </section>
    );
}

function Note({ children }) {
    return <p className="text-xs text-gray-400 mt-3 leading-relaxed">{children}</p>;
}

function Code({ children }) {
    return <code className="bg-gray-100 px-1 rounded text-[11px] text-gray-600">{children}</code>;
}

function Classes({ rows }) {
    return (
        <div className="mt-3 space-y-1 text-xs font-mono text-gray-500">
            {rows.map(([label, value]) => (
                <div key={label}><span className="text-gray-400">{label}: </span>{value}</div>
            ))}
        </div>
    );
}

function Swatch({ bg, label, token, usage }) {
    return (
        <div className="flex flex-col gap-1.5 w-28">
            <div className={`w-16 h-16 rounded-lg border border-black/10 ${bg}`} />
            <div className="text-xs font-medium text-gray-800">{label}</div>
            <div className="text-[11px] text-gray-400 font-mono">{token}</div>
            {usage && <div className="text-[11px] text-gray-500 leading-snug">{usage}</div>}
        </div>
    );
}

function Label({ children }) {
    return <div className="text-[11px] text-gray-400 mb-2">{children}</div>;
}

/* ---------- Chip examples (mirror sidebar.js / FilterChipRow.js) ---------- */

const CHIP_BASE = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm transition-colors';
const CHIP_ACTIVE = 'bg-yellow-50 border-yellow-200 text-black';
const CHIP_INACTIVE = 'bg-white text-gray-600 border-gray-200 hover:border-gray-300';
const CHIP_DISABLED = 'bg-white text-gray-300 border-gray-100 cursor-not-allowed';
const DROPDOWN_INACTIVE = 'bg-white text-gray-700 border-gray-300 hover:border-gray-400';

function ToggleChip({ emoji, label, count, state }) {
    const cls = state === 'active' ? CHIP_ACTIVE : state === 'disabled' ? CHIP_DISABLED : CHIP_INACTIVE;
    return (
        <div className="flex items-center gap-1">
            <button className={`${CHIP_BASE} ${cls}`} disabled={state === 'disabled'}>
                {emoji} {label}
                {state === 'inactive' && count > 0 && <span className="opacity-50">({count})</span>}
            </button>
            {state === 'active' && (
                <button className="text-gray-400 hover:text-gray-600 text-lg leading-none" aria-label="Clear">×</button>
            )}
        </div>
    );
}

function DropdownChip({ label, active }) {
    return (
        <div className="flex items-center gap-1">
            <button className={`${CHIP_BASE} ${active ? CHIP_ACTIVE : DROPDOWN_INACTIVE}`}>
                {label}
                <span className={`text-xs ml-0.5 ${active ? 'opacity-60' : 'opacity-40'}`}>▾</span>
            </button>
            {active && <button className="text-gray-400 hover:text-gray-600 text-lg leading-none" aria-label="Clear">×</button>}
        </div>
    );
}

function MobileChip({ emoji, label, count, active }) {
    return (
        <button
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-sm whitespace-nowrap flex-shrink-0 transition-colors ${
                active ? 'bg-yellow-50 border-yellow-200 text-black hover:bg-yellow-100' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
            }`}
        >
            <span>{emoji}</span>
            {label}
            {!active && count != null && <span className="opacity-50">({count})</span>}
            {active && <span className="ml-0.5">×</span>}
        </button>
    );
}

/* ---------- Icons ---------- */

function StarIcon({ filled }) {
    return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
    );
}

function SearchIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    );
}

export default function StyleguidePage() {
    return (
        <div className="max-w-5xl mx-auto px-6 py-12 lg:flex lg:gap-12">
            {/* Table of contents */}
            <nav className="hidden lg:block w-40 flex-shrink-0">
                <div className="sticky top-12 flex flex-col gap-1.5 text-sm">
                    {SECTIONS.map(([id, label]) => (
                        <a key={id} href={`#${id}`} className="text-gray-500 hover:text-gray-900">{label}</a>
                    ))}
                </div>
            </nav>

            <main className="flex-1 min-w-0 max-w-3xl">
                <div className="mb-12">
                    <h1 className="text-3xl font-semibold mb-1">Visual Design Language</h1>
                    <p className="text-gray-500 text-sm">Bay Area Art Listings — tokens, components and patterns used across the site.</p>
                </div>

                {/* Principles */}
                <Section id="principles" title="Principles">
                    <ul className="space-y-2 text-sm text-gray-700 list-disc pl-5">
                        <li><strong className="font-medium">Neutral by default.</strong> The interface is white and gray so exhibition images and titles carry the color.</li>
                        <li><strong className="font-medium">One accent for selection.</strong> A pale yellow (<Code>yellow-50</Code> / <Code>yellow-200</Code>) marks anything selected: active filter chips, the current tab, List/Map.</li>
                        <li><strong className="font-medium">Status color is a hint, not a fill.</strong> Green, orange and red appear as badge outlines and small dots — never as large surfaces.</li>
                        <li><strong className="font-medium">Black text on color.</strong> Never white text on pastels.</li>
                        <li><strong className="font-medium">Everything stays visible.</strong> Filters with zero results are shown disabled rather than hidden, and mobile and desktop chips always match.</li>
                    </ul>
                </Section>

                {/* Color */}
                <Section id="color" title="Color">
                    <Label>Accent — selection & favorites</Label>
                    <div className="flex flex-wrap gap-6 mb-8">
                        <Swatch bg="bg-yellow-50" label="Selected fill" token="yellow-50" usage="Active chip, tab, toggle" />
                        <Swatch bg="bg-yellow-200" label="Selected border" token="yellow-200" usage="Active chip border" />
                        <Swatch bg="bg-yellow-400" label="Upcoming event" token="yellow-400" usage="Event dot" />
                        <Swatch bg="bg-amber-400" label="Starred" token="amber-400" usage="Filled star icon" />
                        <Swatch bg="bg-amber-100" label="Highlight" token="amber-100" usage="Linked listing flash (3s fade)" />
                    </div>

                    <Label>Status</Label>
                    <div className="flex flex-wrap gap-6 mb-8">
                        <Swatch bg="bg-green-300" label="On View Today" token="green-300" usage="Badge outline" />
                        <Swatch bg="bg-green-400" label="Event today" token="green-400" usage="Event dot" />
                        <Swatch bg="bg-orange-300" label="Starting Today" token="orange-300" usage="Badge outline" />
                        <Swatch bg="bg-red-300" label="Ending Soon" token="red-300" usage="Badge outline (≤ 7 days)" />
                        <Swatch bg="bg-yellow-500" label="Further Triennial" token="yellow-500" usage="Tag badge outline" />
                    </div>

                    <Label>Neutrals</Label>
                    <div className="flex flex-wrap gap-6">
                        <Swatch bg="bg-white" label="Page" token="white" usage="Default background, chips, inputs" />
                        <Swatch bg="bg-gray-50" label="Card" token="gray-50" usage="Location card, day header" />
                        <Swatch bg="bg-gray-100" label="Muted" token="gray-100" usage="Image placeholder, segmented track" />
                        <Swatch bg="bg-gray-200" label="Border / skeleton" token="gray-200" usage="Panel borders, skeleton bars" />
                        <Swatch bg="bg-gray-400" label="Secondary icon" token="gray-400" usage="Icons, meta text, row dashes" />
                        <Swatch bg="bg-gray-700" label="Body" token="gray-700" usage="Notes, event details" />
                        <Swatch bg="bg-gray-900" label="Strong" token="gray-900" usage="Radio dot, headings, primary button" />
                    </div>
                    <Note>
                        UI primitives in <Code>src/components/ui</Code> (shadcn) read the neutral HSL tokens in <Code>globals.css</Code> (<Code>--primary</Code>, <Code>--border</Code>, <Code>--muted</Code>, <Code>--radius: 0.5rem</Code>). Site components use Tailwind palette classes directly.
                    </Note>
                </Section>

                {/* Typography */}
                <Section id="typography" title="Typography" source="Geist Sans / Geist Mono — src/app/layout.js">
                    <div className="space-y-5">
                        {[
                            ['text-3xl font-semibold', 'Page title', 'Static pages, styleguide'],
                            ['text-2xl lg:text-3xl', 'Exhibition Title', 'Listing title (regular weight)'],
                            ['font-semibold', 'Mar 3 – Apr 19, 2026', 'Listing date range'],
                            ['text-base text-gray-700 font-medium', 'Opening Reception', 'Event title'],
                            ['text-sm font-medium', 'Venue name / label', 'Location name, form labels'],
                            ['text-sm text-gray-700', 'Body and notes text for an exhibition description.', 'Notes, event details'],
                            ['text-sm text-gray-500', 'Secondary copy', 'Drawer intros, results count'],
                            ['text-sm text-gray-400', 'Gallery Name · Oakland', 'Event venue line'],
                            ['text-xs text-gray-400', 'Image caption, meta', 'Captions'],
                            ['text-xs uppercase tracking-wider text-gray-400', 'Upcoming Events', 'In-card section label'],
                            ['text-xs font-bold uppercase tracking-wider text-gray-900', 'Saturday, March 7', 'Events day header'],
                        ].map(([cls, sample, usage]) => (
                            <div key={cls} className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-1 sm:gap-6 items-baseline">
                                <p className={cls}>{sample}</p>
                                <span className="text-[11px] text-gray-400">{usage}</span>
                                <code className="text-[11px] text-gray-400 font-mono sm:col-span-2">{cls}</code>
                            </div>
                        ))}
                    </div>
                </Section>

                {/* Status Badges */}
                <Section id="badges" title="Status Badges" source="listing.js · DateNote.js">
                    <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="!border-green-300 text-black hover:bg-green-50 cursor-pointer transition-colors">On View Today</Badge>
                        <Badge variant="outline" className="border-orange-300 hover:bg-orange-50 cursor-pointer transition-colors">Starting Today</Badge>
                        <Badge variant="outline" className="border-red-300 hover:bg-red-50 cursor-pointer transition-colors">Ending Soon</Badge>
                        <Badge variant="outline" className="border-yellow-500 text-black hover:bg-yellow-50 cursor-pointer transition-colors">Further Triennial</Badge>
                    </div>
                    <Classes rows={[
                        ['pattern', 'Badge variant="outline" border-{color}-300 hover:bg-{color}-50'],
                    ]} />
                    <Note>
                        Badges on a listing are clickable and toggle the matching filter. A listing shows at most one date badge — Starting Today wins over Ending Soon. Tag badges (sunflower yellow-500, e.g. Further Triennial) mark listings with a featured tag and sit after the date badges.
                    </Note>
                </Section>

                {/* Indicators */}
                <Section id="indicators" title="Indicators & Icons">
                    <div className="space-y-5">
                        <div>
                            <Label>Event dots — 8×8 circle beside the event title</Label>
                            <div className="flex flex-col gap-2 text-sm">
                                <div className="flex items-start">
                                    <span className="inline-block w-2 h-2 rounded-full mr-1.5 mt-1.5 flex-shrink-0 bg-green-400" />
                                    <span className="font-medium">Artist Talk <span className="text-gray-400 font-normal">— happening today</span></span>
                                </div>
                                <div className="flex items-start">
                                    <span className="inline-block w-2 h-2 rounded-full mr-1.5 mt-1.5 flex-shrink-0 bg-yellow-400" />
                                    <span className="font-medium">Opening Reception <span className="text-gray-400 font-normal">— upcoming</span></span>
                                </div>
                            </div>
                        </div>
                        <div>
                            <Label>Star (FavoriteButton.js) and share — icon buttons, 20px, 1.5 stroke</Label>
                            <div className="flex items-center gap-4">
                                <span className="text-gray-400 hover:text-amber-300"><StarIcon /></span>
                                <span className="text-amber-400"><StarIcon filled /></span>
                                <span className="relative inline-block">
                                    <span className="bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">Link copied</span>
                                </span>
                            </div>
                            <Classes rows={[
                                ['idle', 'text-gray-400 hover:text-gray-600 (star: hover:text-amber-300)'],
                                ['starred', 'text-amber-400, filled'],
                                ['tooltip', 'bg-gray-800 text-white text-xs px-2 py-1 rounded'],
                            ]} />
                        </div>
                        <div>
                            <Label>Emoji filter icons — leading each toggle chip</Label>
                            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-700">
                                <span>☀️ Has Events</span><span>🟢 On View / Happening Today</span><span>👁️ Starting Today</span>
                                <span>⏳ Ending Soon</span><span>🔜 Coming Up</span><span>⭐ Starred</span><span>🚪 Openings</span><span>🖼️ Has Show</span><span>📍 Location</span>
                            </div>
                        </div>
                    </div>
                </Section>

                {/* Filter Chips */}
                <Section id="chips" title="Filter Chips" source="sidebar/sidebar.js · FilterChipRow.js">
                    <Label>Toggle chips — active / inactive / disabled (count = 0)</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                        <ToggleChip emoji="🟢" label="On View Today" state="active" />
                        <ToggleChip emoji="⏳" label="Ending Soon" count={12} state="inactive" />
                        <ToggleChip emoji="🔜" label="Coming Up" count={0} state="disabled" />
                    </div>
                    <Classes rows={[
                        ['base', CHIP_BASE],
                        ['active', CHIP_ACTIVE],
                        ['inactive', CHIP_INACTIVE],
                        ['disabled', CHIP_DISABLED],
                    ]} />
                    <Note>
                        The count shows only while inactive and above zero. On desktop the clear × sits outside the chip (<Code>text-gray-400 text-lg</Code>); on mobile it sits inside.
                    </Note>

                    <div className="mt-8">
                        <Label>Dropdown chips — When / Where (open a drawer or popover)</Label>
                        <div className="flex flex-wrap gap-2">
                            <DropdownChip label="Anytime" />
                            <DropdownChip label="Next 7 Days" active />
                            <DropdownChip label="Anywhere" />
                            <DropdownChip label="Alameda County" active />
                        </div>
                        <Classes rows={[['inactive', DROPDOWN_INACTIVE], ['caret', '▾ text-xs opacity-40 (opacity-60 when active)']]} />
                    </div>

                    <div className="mt-8">
                        <Label>Mobile chip row — horizontal scroll, py-2 for touch</Label>
                        <div className="bg-white border border-gray-200 rounded-lg">
                            <div className="flex flex-row gap-2 px-3 py-2 overflow-x-auto scrollbar-none">
                                <MobileChip emoji="📅" label="Next 7 Days" active />
                                <MobileChip emoji="🟢" label="On View Today" count={48} />
                                <MobileChip emoji="⏳" label="Ending Soon" count={12} />
                                <MobileChip emoji="⭐" label="Starred" />
                            </div>
                        </div>
                    </div>
                    <Note>Filter parity: every chip in the sidebar exists in the mobile row with the same label, emoji, states and disabled rule.</Note>
                </Section>

                {/* Segmented controls */}
                <Section id="segmented" title="Segmented Controls">
                    <div className="space-y-6">
                        <div>
                            <Label>Bordered segments — Exhibitions / Events tab, List / Map toggle</Label>
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-stretch border border-gray-300 rounded-lg overflow-hidden text-sm w-64">
                                    <button className="flex-1 py-2 border-r border-gray-300 font-medium text-black bg-yellow-50">Exhibitions</button>
                                    <button className="flex-1 py-2 text-black">Events</button>
                                </div>
                                <div className="flex items-stretch border border-gray-300 rounded-lg overflow-hidden text-sm">
                                    <button className="px-3 py-1.5 border-r border-gray-300 font-medium text-black bg-yellow-50">List</button>
                                    <button className="px-3 py-1.5 text-black">Map</button>
                                </div>
                            </div>
                            <Classes rows={[['selected', 'font-medium text-black bg-yellow-50'], ['container', 'border border-gray-300 rounded-lg overflow-hidden']]} />
                            <Note>On mobile (<Code>MobileViewToggleBar.js</Code>) the same states sit edge to edge in a 40px bar with <Code>border-b border-gray-300</Code> dividers.</Note>
                        </div>
                        <div>
                            <Label>Pill tabs — inside drawers and sheets</Label>
                            <div className="flex bg-gray-100 rounded-xl p-1 w-72">
                                <button className="flex-1 py-2 text-sm font-medium rounded-lg bg-white text-gray-900 shadow-sm">Date range</button>
                                <button className="flex-1 py-2 text-sm font-medium rounded-lg text-gray-500">Custom</button>
                            </div>
                        </div>
                    </div>
                </Section>

                {/* Inputs */}
                <Section id="inputs" title="Inputs">
                    <div className="space-y-6">
                        <div>
                            <Label>Search (SearchInput.js) — pill, 32px</Label>
                            <div className="relative flex items-center max-w-xs">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><SearchIcon /></span>
                                <input
                                    type="text"
                                    className="h-8 w-full text-sm rounded-full border border-gray-300 bg-white pl-8 pr-7 outline-none focus:border-gray-500 placeholder:text-gray-400"
                                    placeholder="Search exhibitions..."
                                />
                            </div>
                        </div>
                        <div>
                            <Label>Date field — drawers / sheets</Label>
                            <div className="flex flex-col gap-1.5 max-w-xs">
                                <label className="text-sm text-gray-500">Start date</label>
                                <input type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900" />
                            </div>
                        </div>
                        <div>
                            <Label>Radio list — preset options</Label>
                            <div className="max-w-xs border-b border-gray-100">
                                {[['Anytime', false], ['Next 7 Days', true], ['This Month', false]].map(([label, selected]) => (
                                    <button key={label} className={`flex items-center gap-3 w-full px-4 py-3 text-left text-sm border-t border-gray-100 ${selected ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>
                                        <span className={`flex-shrink-0 w-4 h-4 rounded-full border flex items-center justify-center ${selected ? 'bg-gray-900 border-gray-900' : 'border-gray-300 bg-white'}`}>
                                            {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                        </span>
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </Section>

                {/* Buttons */}
                <Section id="buttons" title="Buttons & Links" source="components/ui/button.tsx">
                    <div className="flex flex-wrap items-center gap-4">
                        <Button>Done</Button>
                        <Button variant="outline">Outline</Button>
                        <button className="text-sm text-gray-400 underline hover:text-gray-600 transition-colors">Reset</button>
                        <a href="#buttons" className="underline text-sm">Directions</a>
                        <button className="p-1.5 rounded-full bg-white border border-gray-200 hover:bg-gray-50 transition-colors" aria-label="Close panel"><CloseIcon /></button>
                    </div>
                    <Classes rows={[
                        ['primary', '<Button> — full width at the foot of drawers / dialogs'],
                        ['quiet action', 'text-sm text-gray-400 underline hover:text-gray-600'],
                        ['inline link', 'underline (no color change); hover:underline for titles'],
                        ['panel close', 'p-1.5 rounded-full bg-white border border-gray-200 absolute top-3 right-3'],
                    ]} />
                </Section>

                {/* Listing anatomy */}
                <Section id="listing" title="Listing Anatomy" source="listing.js">
                    <div className="border-y border-dashed border-gray-400 py-5 flex flex-col md:flex-row gap-4 justify-between">
                        <div className="flex flex-col md:flex-row gap-4 md:w-1/2">
                            <div className="w-full md:w-28 aspect-[4/3] md:aspect-square bg-gray-100 rounded flex-shrink-0" />
                            <div className="flex flex-col">
                                <span className="text-2xl md:-mt-1 mb-2">Exhibition Title</span>
                                <div className="font-semibold mb-1 text-sm">Mar 3 – Apr 19</div>
                                <div className="flex items-center gap-1 mt-2 text-gray-400"><StarIcon /></div>
                            </div>
                        </div>
                        <div className="flex flex-col gap-2 md:w-1/2">
                            <div className="flex flex-wrap gap-2">
                                <Badge variant="outline" className="border-red-300">Ending Soon</Badge>
                            </div>
                            <div className="text-xs uppercase tracking-wider text-gray-400">Upcoming Events</div>
                            <div className="flex items-start text-sm">
                                <span className="inline-block w-2 h-2 rounded-full mr-1.5 mt-1.5 flex-shrink-0 bg-yellow-400" />
                                <span className="font-medium">Closing Reception</span>
                            </div>
                            <div className="bg-gray-50 rounded p-3 flex gap-2 text-sm text-gray-600">
                                <span className="text-base leading-snug flex-shrink-0">📍</span>
                                <div className="flex flex-col gap-1">
                                    <span className="font-medium text-gray-900">Gallery Name</span>
                                    <span className="text-sm leading-tight">Oakland</span>
                                    <span className="underline w-fit">Today 11am–5pm</span>
                                    <div className="flex items-center gap-3 mt-0.5"><span className="underline">Directions</span><span className="underline">Website</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <Classes rows={[
                        ['row', 'border-b border-dashed border-gray-400 py-5'],
                        ['image', 'w-36 h-36 rounded object-cover (mobile: full width, aspect-[4/3])'],
                        ['location card', 'bg-gray-50 rounded p-3 text-sm text-gray-600'],
                        ['event divider', 'border-b border-dashed border-gray-100'],
                        ['highlight', '.listing-highlight — amber-100 fading out over 3s'],
                    ]} />
                </Section>

                {/* Events list */}
                <Section id="events" title="Events List" source="events/EventsView.js">
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <h3 className="bg-gray-50 text-xs font-bold uppercase tracking-wider text-gray-900 pt-3 pb-2 border-b border-gray-200 px-3">Saturday, March 7</h3>
                        <div className="divide-y divide-gray-200">
                            <div className="py-3 px-3">
                                <p className="text-sm text-gray-400 truncate mb-0.5">Gallery Name · San Francisco</p>
                                <p className="text-base text-gray-700 font-medium">Opening Reception</p>
                                <p className="text-sm text-gray-700">6–8pm</p>
                                <p className="text-sm text-gray-700">Part of: Exhibition Title</p>
                            </div>
                            <div className="py-3 px-3">
                                <p className="text-sm text-gray-400 truncate mb-0.5">Another Space · Berkeley</p>
                                <p className="text-base text-gray-700 font-medium">Artist Talk</p>
                                <p className="text-sm text-gray-700">2pm</p>
                            </div>
                        </div>
                    </div>
                    <Note>Day headers are sticky (<Code>top-[140px]</Code> mobile, <Code>lg:top-10</Code> desktop). Rows split with <Code>divide-y divide-gray-200</Code>.</Note>
                </Section>

                {/* Loading & empty */}
                <Section id="states" title="Loading & Empty" source="LoadingSkeleton.js · EventsView.js">
                    <div className="grid sm:grid-cols-2 gap-6">
                        <div className="animate-pulse border border-gray-100 rounded-lg p-4 flex gap-4">
                            <div className="w-20 h-20 bg-gray-200 rounded flex-shrink-0" />
                            <div className="flex flex-col flex-1 gap-2">
                                <div className="h-6 bg-gray-200 rounded w-3/4" />
                                <div className="h-4 bg-gray-200 rounded w-full" />
                                <div className="h-4 bg-gray-200 rounded w-2/3" />
                            </div>
                        </div>
                        <div className="border border-gray-100 rounded-lg text-center flex flex-col justify-center text-xl py-6">
                            <p className="pb-2">No Events</p>
                            <p className="pb-2">¯\_(ツ)_/¯</p>
                            <p className="text-base">Try changing your filters.</p>
                        </div>
                    </div>
                    <Note>Skeletons use <Code>bg-gray-200 rounded</Code> bars with <Code>animate-pulse</Code>, laid out like the real listing row. Empty states are centered, large text (<Code>text-2xl py-36</Code> in place).</Note>
                </Section>

                {/* Surfaces */}
                <Section id="surfaces" title="Surfaces & Panels">
                    <div className="space-y-5">
                        <div>
                            <div className="border-b border-dashed border-gray-400 pb-2 mb-1 text-sm text-gray-600">Listing row separator</div>
                            <code className="text-[11px] text-gray-400">border-b border-dashed border-gray-400</code>
                        </div>
                        <div>
                            <div className="border-b border-gray-200 pb-2 mb-1 text-sm text-gray-600">Toolbar / panel border</div>
                            <code className="text-[11px] text-gray-400">border-b border-gray-200</code>
                        </div>
                        <div>
                            <div className="border-t border-gray-100 pt-2 mb-1 text-sm text-gray-600">Light inner divider (results count, list rows)</div>
                            <code className="text-[11px] text-gray-400">border-t border-gray-100</code>
                        </div>
                        <div>
                            <div className="relative h-32 bg-gray-100 rounded-lg overflow-hidden">
                                <div className="absolute inset-y-0 right-0 w-1/2 bg-white shadow-xl p-4 text-sm">
                                    <span className="absolute top-3 right-3 p-1.5 rounded-full bg-white border border-gray-200"><CloseIcon /></span>
                                    <p className="text-gray-500 pt-6">Side pane</p>
                                </div>
                            </div>
                            <Classes rows={[
                                ['side pane', 'fixed inset-y-0 right-0 w-full max-w-sm|lg bg-white shadow-xl z-[60]'],
                                ['mobile drawer', '<Drawer> from bottom, pb-[env(safe-area-inset-bottom)]'],
                                ['toolbar', 'sticky top-0 z-40 bg-white border-b border-gray-200'],
                            ]} />
                        </div>
                    </div>
                </Section>
            </main>
        </div>
    );
}
