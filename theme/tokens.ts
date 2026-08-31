export const palette = {
    // Surfaces
    bg: '#FDF8F9', // page background, faint rose tint
    surface: '#FFFFFF', // sheets, modals
    line: '#F0E4E8', // hairline rules and dividers
    lineStrong: '#E3D2D8', // dividers that need to read as a real break

    // Ink
    ink: '#2E2A2C', // primary text
    inkSoft: '#7C7175', // secondary text, labels
    inkFaint: '#B3A8AC', // placeholders, disabled

    // Brand
    rose: '#C4547A', // primary actions
    rosePressed: '#A94466',
    roseSoft: '#F9E3EA', // tinted fills
    roseFold: '#EFC9D8', // the underside of the folded corner on opened items
    expiredRow: '#FBEBEF', // faint wash behind rows that are past their date
    sage: '#5E9E7E', // secondary accent, "all good" states
    sageSoft: '#E4F1EA',
} as const;


export const statusColors = {
    fresh: { fg: '#5E9E7E', bg: '#E4F1EA' },
    soon: { fg: '#C08A34', bg: '#F8EEDB' },
    urgent: { fg: '#D2694F', bg: '#FAE5DE' },
    expired: { fg: '#C4547A', bg: '#F9E3EA' },
    unknown: { fg: '#A69AA0', bg: '#F2ECEE' },
} as const;

export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
} as const;

export const radius = {
    sm: 8,
    md: 12,
    lg: 20,
    pill: 999,
} as const;

export const type = {
    display: { fontSize: 40, fontWeight: '300', letterSpacing: -1 },
    title: { fontSize: 28, fontWeight: '600', letterSpacing: -0.5 },
    heading: { fontSize: 20, fontWeight: '600', letterSpacing: -0.3 },
    body: { fontSize: 16, fontWeight: '400' },
    label: { fontSize: 13, fontWeight: '500', letterSpacing: 0.2 },
    caption: { fontSize: 11, fontWeight: '500', letterSpacing: 0.6 },
} as const;

export const layout = {
    rowHeight: 92,
    thumbSize: 64,
    foldSize: 18,
    edgeBarWidth: 3, // the vertical status bar at the row's leading edge
    screenPadding: spacing.xl,
} as const;