'use client'

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';
import { extractPortableTextContent } from '../../../utils/helpers';
import { linkifyText } from '../../../utils/linkifyText';
import HoursPopup from '../HoursPopup';
import { formatDate, getTodayName, generateSlug, cityFromAddress } from '../../../utils/shared';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import Image from 'next/image';
import CalendarLink from '../CalendarLink';
import NotesRenderer from '../NotesRenderer';
import DateNote from '../DateNote';
import { Badge } from '@/components/ui/badge';
import FavoriteButton from '../FavoriteButton';

// Dynamically import MapContainer, TileLayer, Marker, and Popup from react-leaflet
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });

// MapController fits the map to visible marker positions when a county is selected or flies to user location
const MapController = dynamic(
    () => Promise.all([import('react-leaflet'), import('leaflet')]).then(([rl, L]) => {
        const useMap = rl.useMap;
        function Controller({ selectedCounty, markerPositions, userLocation }) {
            const map = useMap();
            useEffect(() => {
                if (userLocation) {
                    map.flyTo([userLocation.lat, userLocation.lng], 13, { duration: 0.8 });
                    return;
                }
                const hasCounty = selectedCounty?.length > 0;
                if (!hasCounty) {
                    map.flyTo([37.7749, -122.4194], 10, { duration: 0.8 });
                    return;
                }
                if (markerPositions.length === 0) return;
                if (markerPositions.length === 1) {
                    map.flyTo(markerPositions[0], 14, { duration: 0.8 });
                    return;
                }
                const bounds = L.latLngBounds(markerPositions);
                map.flyToBounds(bounds, { padding: [60, 60], maxZoom: 14, duration: 1.2 });
            }, [selectedCounty?.length, markerPositions.length, userLocation?.lat, userLocation?.lng]);
            return null;
        }
        return Controller;
    }),
    { ssr: false }
);

// Render sub-events (openings) matching the list view style
function renderOpenings(item) {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
    const upcoming = item.openings
        ?.filter(o => o.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date)) || [];
    if (!upcoming.length) return null;
    return (
        <div className="flex flex-col gap-1 mt-1">
            {upcoming.map((opening, idx) => {
                const isToday = opening.date === today;
                return (
                    <div key={opening._key || idx} className="text-sm border-b border-dashed border-gray-100 pb-1.5 last:border-0 last:pb-0">
                        <div className="flex flex-col">
                            <div className="flex items-start">
                                <span className={`inline-block w-2 h-2 rounded-full mr-1.5 mt-1.5 flex-shrink-0 ${isToday ? 'bg-green-400' : 'bg-yellow-400'}`}></span>
                                <span className="font-medium">{opening.title}</span>
                            </div>
                            <div className="text-gray-700 pl-3.5">
                                <CalendarLink
                                    dateLabel={`${new Date(opening.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' })}${opening.time ? ` ${opening.time}` : ''}`}
                                    singleEvent={{
                                        title: opening.title,
                                        date: opening.date,
                                        time: opening.time,
                                        locationName: item.locationName,
                                    }}
                                />
                            </div>
                        </div>
                        {opening.note && <div className="text-gray-600 pl-3.5">{linkifyText(opening.note)}</div>}
                    </div>
                );
            })}
        </div>
    );
}

// ShowCard mirrors the mobile list view layout
function ShowCard({ item, formatDate }) {
    const [copied, setCopied] = useState(false);
    const [clipboardCopied, setClipboardCopied] = useState(false);

    const handleShare = () => {
        const slug = generateSlug(item.Event);
        const url = `${window.location.origin}/s/${slug}`;
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);

        const showTooltip = () => {
            setClipboardCopied(true);
            setTimeout(() => setClipboardCopied(false), 1200);
        };

        const copyToClipboard = () => {
            if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(url).then(showTooltip).catch(() => {});
            } else {
                try {
                    const el = document.createElement('textarea');
                    el.value = url;
                    el.style.cssText = 'position:fixed;top:-9999px;opacity:0';
                    document.body.appendChild(el);
                    el.select();
                    document.execCommand('copy');
                    document.body.removeChild(el);
                    showTooltip();
                } catch {}
            }
        };

        if (navigator.share) {
            navigator.share({ title: item.Event, url }).catch((err) => {
                if (err.name !== 'AbortError') copyToClipboard();
            });
        } else {
            copyToClipboard();
        }
    };

    return (
        <div className="border-b border-dashed border-gray-300 py-4 last:border-0 flex flex-col gap-2">
            {/* Image */}
            {item.eventImageUrl && (
                <div className="w-full bg-gray-100 rounded overflow-hidden mb-1">
                    <div className="relative w-full aspect-[4/3]">
                        {item.eventImageUrl.includes('cdn.sanity.io') ? (
                            <Image
                                src={item.eventImageUrl}
                                alt={item.eventImageCaption || item.Event}
                                fill
                                className="object-cover"
                                sizes="100vw"
                            />
                        ) : (
                            <img
                                src={item.eventImageUrl}
                                alt={item.eventImageCaption || item.Event}
                                className="w-full h-full object-cover"
                            />
                        )}
                    </div>
                    {item.eventImageCaption && (
                        <p className="text-xs text-gray-400 px-2.5 py-2 leading-snug">{item.eventImageCaption}</p>
                    )}
                </div>
            )}

            {/* Title */}
            <div className="mb-1">
                {item.EventUrl ? (
                    <a href={item.EventUrl} target="_blank" rel="noopener noreferrer" className="text-2xl">
                        <h3>{item.Event}<svg xmlns="http://www.w3.org/2000/svg" className="inline-block ml-1 w-4 h-4 align-baseline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg></h3>
                    </a>
                ) : (
                    <span className="text-2xl"><h3>{item.Event}</h3></span>
                )}
            </div>

            {/* Date */}
            <div className="font-semibold mb-1">
                <CalendarLink listing={item} location="" dateLabel={item.DateOverride || `${formatDate(item.StartDate)} - ${formatDate(item.EndDate)}`} />
            </div>

            {/* Badges */}
            <div className="flex flex-row flex-wrap gap-2">
                <DateNote startDate={item.StartDate} endDate={item.EndDate} endingSoonOnly={false} setEndingSoonOnly={() => {}} openingTodayOnly={false} setOpeningTodayOnly={() => {}} />
                {item.isOnViewToday && (
                    <Badge variant="outline" className="!border-green-300 text-black">On View Today</Badge>
                )}
            </div>

            {/* Notes */}
            <NotesRenderer notes={item.Notes} itemIndex={item._id} />

            {/* Sub-events */}
            {renderOpenings(item)}

            {/* Actions */}
            <div className="flex items-center gap-1 mt-1">
                <FavoriteButton listingId={item._id} />
                <button
                    onClick={handleShare}
                    aria-label="Share"
                    className={`pt-0 pb-1 px-1 -mt-2 relative ${copied ? 'share-icon-active' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    {clipboardCopied && (
                        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none">
                            Copied!
                        </span>
                    )}
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                        <polyline points="16 6 12 2 8 6"/>
                        <line x1="12" y1="2" x2="12" y2="15"/>
                    </svg>
                </button>
            </div>
        </div>
    );
}

// Mobile bottom sheet content for a location group
function EventRow({ event }) {
    const dateLabel = new Date(event.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' });
    return (
        <div className="border-b border-dashed border-gray-300 py-3 last:border-0 text-sm">
            <p className="text-base font-medium text-gray-700">
                {event.url
                    ? <a href={event.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{event.title}</a>
                    : event.title}
            </p>
            <p className="text-gray-700">{dateLabel}{event.time ? ` · ${event.time}` : ''}</p>
            {event.relatedShow && <p className="text-gray-700">Part of: {event.relatedShow}</p>}
            {event.note && <p className="text-gray-700">{linkifyText(event.note)}</p>}
        </div>
    );
}

function LocationSheet({ group, formatDate, mode }) {
    if (!group) return null;
    const { locationName, locationAddress, locationUrl, locationHours, location, items } = group;
    const city = location?.City || cityFromAddress(locationAddress);
    const todayName = getTodayName();
    const todayHoursRaw = locationHours?.[todayName];
    const todayHoursDisplay = todayHoursRaw
        ? todayHoursRaw.replace(`${todayName}: `, '').replace(`${todayName}:`, '')
        : null;
    const todayIsClosed = !todayHoursRaw || todayHoursRaw.toLowerCase().includes('closed');

    return (
        <div className="flex flex-col min-h-0 flex-1">
            {/* Sticky header */}
            <div className="px-4 pt-2 pb-3 border-b border-gray-100">
                <div className="mb-2">
                    <h2 className="text-lg font-semibold">{locationName}</h2>
                    {city && <p className="text-sm text-gray-500">{city}</p>}
                </div>
                <div className="flex gap-4 text-sm">
                    <a
                        className="flex items-start gap-1.5 text-gray-600 hover:text-black underline decoration-dashed"
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationAddress)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        {locationAddress}
                    </a>
                </div>
                {locationHours && (
                    <div className="flex gap-4 mt-2 text-sm">
                        <HoursPopup locationName={locationName} locationHours={locationHours} locationUrl={locationUrl}>
                            <button className="flex items-start gap-1.5 text-gray-600 hover:text-black underline decoration-dashed">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                Today: {todayIsClosed ? 'Closed' : todayHoursDisplay}
                            </button>
                        </HoursPopup>
                    </div>
                )}
                <div className="flex gap-4 mt-2 text-sm">
                    {locationUrl && (
                        <a
                            className="flex items-center gap-1.5 text-gray-600 hover:text-black underline decoration-dashed"
                            href={locationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                            Website
                        </a>
                    )}
                </div>
            </div>

            {/* Scrollable show list */}
            <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3 pb-[env(safe-area-inset-bottom)]">
                {items.length === 0 ? (
                    <p className="text-sm text-gray-400">{mode === 'events' ? 'No upcoming events' : 'No current exhibitions'}</p>
                ) : mode === 'events' ? (
                    items.map((item, i) => <EventRow key={item._id || i} event={item} />)
                ) : (
                    items.map((item, i) => (
                        <ShowCard key={i} item={item} formatDate={formatDate} />
                    ))
                )}
            </div>
        </div>
    );
}

function getVenueEmoji(venueTypes) {
    if (!venueTypes?.length) return null;
    const priority = [
        [['art_gallery', 'art_studio'], '🖼️'],
        [['art_museum', 'museum', 'history_museum'], '🏛️'],
        [['performing_arts_theater', 'auditorium', 'live_music_venue', 'event_venue', 'convention_center', 'movie_theater'], '🎭'],
        [['cultural_center', 'community_center', 'non_profit_organization', 'association_or_organization'], '🏢'],
        [['university', 'educational_institution'], '🎓'],
        [['park', 'garden', 'farm', 'vineyard', 'hiking_area', 'sculpture'], '🌿'],
    ];
    for (const [types, emoji] of priority) {
        if (types.some(t => venueTypes.includes(t))) return emoji;
    }
    return null;
}

export default function MapView({
    filteredListings,
    locations,
    highlightsOnly,
    selectedLocation,
    selectedCounty,
    searchTerm,
    userLocation,
    hasShowOnly = false,
    hasActiveFilters = false,
    mode = 'exhibitions',
    events = [],
}) {
    const [L, setL] = useState(null);
    const [isMobile, setIsMobile] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState(null);

    // Load Leaflet when component mounts
    useEffect(() => {
        import('leaflet').then(L => {
            setL(L);
        });
    }, []);

    useEffect(() => {
        const check = () => setIsMobile(window.innerWidth < 1024);
        check();
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

    if (!L) {
        return (
            <div className="h-full border w-full flex items-center justify-center" role="status" aria-label="Loading map">
                <div className="animate-pulse text-2xl text-gray-500">Loading map...</div>
            </div>
        );
    }

    // Filter listings for map display
    const filteredItems = filteredListings
        .filter(item => highlightsOnly ? item.Highlight : true)
        .filter(item => selectedLocation ? item.locationName === selectedLocation : true)
        // Skip listings whose venue reference didn't resolve — they can't be plotted
        .filter(item => item.locationName && item.locationName.toLowerCase() !== 'various')
        .filter(item => {
            const searchLower = (searchTerm || '').toLowerCase();

            return (item.Event || '').toLowerCase().includes(searchLower) ||
                   item.locationName.toLowerCase().includes(searchLower) ||
                   (item.locationAddress ? item.locationAddress.toLowerCase().includes(searchLower) : false) ||
                   extractPortableTextContent(item.Notes).toLowerCase().includes(searchLower) ||
                   (item.locationUrl ? item.locationUrl.toLowerCase().includes(searchLower) : false);
        });

    // Group listings by location coordinates
    const locationGroups = {};

    if (mode === 'events') {
        events.forEach(event => {
            const geo = event.locationGeolocation;
            if (!geo || event.locationName?.toLowerCase() === 'various') return;
            const key = `${geo.lat},${geo.lng}`;
            if (!locationGroups[key]) {
                locationGroups[key] = {
                    position: [geo.lat, geo.lng],
                    location: { City: event.locationCity },
                    locationName: event.locationName,
                    locationAddress: event.locationAddress,
                    locationUrl: event.locationUrl,
                    items: [],
                };
            }
            locationGroups[key].items.push(event);
        });
    }

    (mode === 'events' ? [] : filteredItems).forEach(item => {
        const location = locations.find(loc => loc.Name === item.locationName);
        if (location && location.Geolocation) {
            const key = `${location.Geolocation.lat},${location.Geolocation.lng}`;
            if (!locationGroups[key]) {
                locationGroups[key] = {
                    position: [location.Geolocation.lat, location.Geolocation.lng],
                    location: location,
                    locationName: item.locationName,
                    locationAddress: item.locationAddress,
                    locationUrl: item.locationUrl,
                    locationHours: item.locationHours,
                    items: []
                };
            }
            locationGroups[key].items.push(item);
        }
    });

    // Only show grey markers when no filters are active — any filter that reduces
    // the listing set would make grey markers misleading noise
    if (!hasActiveFilters && mode !== 'events') {
        locations.forEach(loc => {
            if (!loc.Geolocation || loc.Name?.toLowerCase() === 'various') return;
            const key = `${loc.Geolocation.lat},${loc.Geolocation.lng}`;
            if (!locationGroups[key]) {
                locationGroups[key] = {
                    position: [loc.Geolocation.lat, loc.Geolocation.lng],
                    location: loc,
                    locationName: loc.Name,
                    locationAddress: loc.Address,
                    locationUrl: loc.Url,
                    locationHours: loc.Hours,
                    items: [],
                    isEmpty: true,
                };
            }
        });
    }

    const markerPositions = Object.values(locationGroups).filter(g => !g.isEmpty).map(g => g.position);

    // Blue dot icon for user's position
    const userLocationIconUrl = `data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='10' cy='10' r='9' fill='%234A90D9' stroke='white' stroke-width='2'/%3E%3Ccircle cx='10' cy='10' r='4' fill='white'/%3E%3C/svg%3E`;

    const userMarker = userLocation ? (
        <Marker
            key="user-location"
            position={[userLocation.lat, userLocation.lng]}
            icon={L.icon({
                iconUrl: userLocationIconUrl,
                iconSize: [20, 20],
                iconAnchor: [10, 10],
                popupAnchor: [0, -12]
            })}
        >
        </Marker>
    ) : null;


    const markers = Object.entries(locationGroups).filter(([, group]) => {
        if (hasShowOnly && group.isEmpty) return false;
        return true;
    }).map(([key, group]) => {
        const totalItems = group.items.length;

        // Check if any item in the group is "on view today" using the pre-computed flag
        // (accounts for both show dates AND venue hours)
        const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
        const hasOnViewToday = mode === 'events'
            ? group.items.some(item => item.date === todayStr)
            : group.items.some(item => item.isOnViewToday === true);


        const singlePinOpenIcon = `data:image/svg+xml,%3Csvg width='24' height='24' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M21 10C21 17 12 23 12 23C12 23 3 17 3 10C3 7.61305 3.94821 5.32387 5.63604 3.63604C7.32387 1.94821 9.61305 1 12 1C14.3869 1 16.6761 1.94821 18.364 3.63604C20.0518 5.32387 21 7.61305 21 10Z' fill='%23F5E8A0' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M12 13C13.6569 13 15 11.6569 15 10C15 8.34315 13.6569 7 12 7C10.3431 7 9 8.34315 9 10C9 11.6569 10.3431 13 12 13Z' fill='%2393D884' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E`;
        const singlePinClosedIcon = `data:image/svg+xml,%3Csvg width='24' height='24' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M21 10C21 17 12 23 12 23C12 23 3 17 3 10C3 7.61305 3.94821 5.32387 5.63604 3.63604C7.32387 1.94821 9.61305 1 12 1C14.3869 1 16.6761 1.94821 18.364 3.63604C20.0518 5.32387 21 7.61305 21 10Z' fill='%23F5E8A0' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E`;
        const multiplePinOpenIcon = `data:image/svg+xml,%3Csvg width='24' height='24' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cg clip-path='url(%23clip0_2001_97)'%3E%3Cpath d='M19 10C19 17 10 23 10 23C10 23 1 17 1 10C1 7.61305 1.94821 5.32387 3.63604 3.63604C5.32387 1.94821 7.61305 1 10 1C12.3869 1 14.6761 1.94821 16.364 3.63604C18.0518 5.32387 19 7.61305 19 10Z' fill='%23F5E8A0' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M21 10C21 17 12 23 12 23C12 23 3 17 3 10C3 7.61305 3.94821 5.32387 5.63604 3.63604C7.32387 1.94821 9.61305 1 12 1C14.3869 1 16.6761 1.94821 18.364 3.63604C20.0518 5.32387 21 7.61305 21 10Z' fill='%23F5E8A0' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M23 10C23 17 14 23 14 23C14 23 5 17 5 10C5 7.61305 5.94821 5.32387 7.63604 3.63604C9.32387 1.94821 11.6131 1 14 1C16.3869 1 18.6761 1.94821 20.364 3.63604C22.0518 5.32387 23 7.61305 23 10Z' fill='%23F5E8A0' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M14 13C15.6569 13 17 11.6569 17 10C17 8.34315 15.6569 7 14 7C12.3431 7 11 8.34315 11 10C11 11.6569 12.3431 13 14 13Z' fill='%2393D884' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/g%3E%3Cdefs%3E%3CclipPath id='clip0_2001_97'%3E%3Crect width='24' height='24' fill='white'/%3E%3C/clipPath%3E%3C/defs%3E%3C/svg%3E`;
        const multiplePinClosedIcon = `data:image/svg+xml,%3Csvg width='24' height='24' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cg clip-path='url(%23clip0_2001_109)'%3E%3Cpath d='M19 10C19 17 10 23 10 23C10 23 1 17 1 10C1 7.61305 1.94821 5.32387 3.63604 3.63604C5.32387 1.94821 7.61305 1 10 1C12.3869 1 14.6761 1.94821 16.364 3.63604C18.0518 5.32387 19 7.61305 19 10Z' fill='%23F5E8A0' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M21 10C21 17 12 23 12 23C12 23 3 17 3 10C3 7.61305 3.94821 5.32387 5.63604 3.63604C7.32387 1.94821 9.61305 1 12 1C14.3869 1 16.6761 1.94821 18.364 3.63604C20.0518 5.32387 21 7.61305 21 10Z' fill='%23F5E8A0' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M23 10C23 17 14 23 14 23C14 23 5 17 5 10C5 7.61305 5.94821 5.32387 7.63604 3.63604C9.32387 1.94821 11.6131 1 14 1C16.3869 1 18.6761 1.94821 20.364 3.63604C22.0518 5.32387 23 7.61305 23 10Z' fill='%23F5E8A0' stroke='black' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/g%3E%3Cdefs%3E%3CclipPath id='clip0_2001_109'%3E%3Crect width='24' height='24' fill='white'/%3E%3C/clipPath%3E%3C/defs%3E%3C/svg%3E`;
        const emptyPinIcon = `data:image/svg+xml,%3Csvg width='24' height='24' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M21 10C21 17 12 23 12 23C12 23 3 17 3 10C3 7.61305 3.94821 5.32387 5.63604 3.63604C7.32387 1.94821 9.61305 1 12 1C14.3869 1 16.6761 1.94821 18.364 3.63604C20.0518 5.32387 21 7.61305 21 10Z' fill='%23E5E7EB' stroke='%239CA3AF' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E`;

        const getIconUrl = () => {
            if (group.isEmpty) return emptyPinIcon;
            if (totalItems > 1) return hasOnViewToday ? multiplePinOpenIcon : multiplePinClosedIcon;
            return hasOnViewToday ? singlePinOpenIcon : singlePinClosedIcon;
        };

        return (
            <Marker
                key={key}
                position={group.position}
                icon={L.icon({
                    iconUrl: getIconUrl(),
                    iconSize: [24, 24],
                    iconAnchor: [12, 23],
                    popupAnchor: [0, -23]
                })}
                eventHandlers={{
                    click: () => setSelectedGroup(group)
                }}
            >
            </Marker>
        );
    });

    return (
        <div id="map-view" className="w-full h-full relative">
            <div className="h-full w-full">
                <MapContainer center={[37.7749, -122.4194]} zoom={10} scrollWheelZoom={true} className="h-full w-full z-0">
                    <TileLayer
                        attribution='&copy; <a href="https://stadiamaps.com/">Stadia Maps</a>, &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="http://openstreetmap.org">OpenStreetMap</a> contributors'
                        url="https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png"
                    />
                    <MapController selectedCounty={selectedCounty} markerPositions={markerPositions} userLocation={userLocation} />
                    {markers}
                    {userMarker}
                </MapContainer>
            </div>

            {/* Desktop side panel */}
            <div className={`hidden lg:flex flex-col absolute top-0 bottom-0 right-0 w-96 bg-white shadow-xl z-[1000] transition-transform duration-300 ease-in-out ${selectedGroup ? 'translate-x-0' : 'translate-x-full'}`}>
                {selectedGroup && (
                    <>
                        <button
                            onClick={() => setSelectedGroup(null)}
                            className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                            aria-label="Close panel"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                        <LocationSheet group={selectedGroup} formatDate={formatDate} mode={mode} />
                    </>
                )}
            </div>

            {/* Mobile bottom sheet */}
            <Drawer open={isMobile && !!selectedGroup} onOpenChange={(open) => { if (!open) setSelectedGroup(null); }}>
                <DrawerContent className="flex flex-col max-h-[70vh]">
                    <LocationSheet group={selectedGroup} formatDate={formatDate} mode={mode} />
                </DrawerContent>
            </Drawer>
        </div>
    );
}
