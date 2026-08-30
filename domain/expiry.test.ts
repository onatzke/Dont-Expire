import {
    computeEffectiveExpiry,
    daysRemaining,
    formatDate,
    formatRemaining,
    parseDisplayDate,
    statusFor,
} from './expiry';

const base = {
    expiryDate: null,
    isOpened: false,
    openedAt: null,
    daysAfterOpen: null,
};

describe('computeEffectiveExpiry', () => {
    it('returns null when nothing is known', () => {
        expect(computeEffectiveExpiry(base)).toBeNull();
    });

    it('uses the printed date when the pack is unopened', () => {
        expect(computeEffectiveExpiry({ ...base, expiryDate: '2026-09-10' })).toBe(
            '2026-09-10'
        );
    });

    it('uses opened-plus-N when there is no printed date', () => {
        expect(
            computeEffectiveExpiry({
                ...base,
                isOpened: true,
                openedAt: '2026-08-30',
                daysAfterOpen: 3,
            })
        ).toBe('2026-09-02');
    });

    it('picks whichever date comes first', () => {
        expect(
            computeEffectiveExpiry({
                expiryDate: '2026-09-20',
                isOpened: true,
                openedAt: '2026-08-30',
                daysAfterOpen: 3,
            })
        ).toBe('2026-09-02');

        expect(
            computeEffectiveExpiry({
                expiryDate: '2026-08-31',
                isOpened: true,
                openedAt: '2026-08-30',
                daysAfterOpen: 3,
            })
        ).toBe('2026-08-31');
    });

    it('compares dates across a month boundary', () => {
        expect(
            computeEffectiveExpiry({
                expiryDate: '2026-12-01',
                isOpened: true,
                openedAt: '2026-08-30',
                daysAfterOpen: 5,
            })
        ).toBe('2026-09-04');
    });

    it('handles being opened on its last good day', () => {
        expect(
            computeEffectiveExpiry({
                ...base,
                isOpened: true,
                openedAt: '2026-08-30',
                daysAfterOpen: 0,
            })
        ).toBe('2026-08-30');
    });

    it('ignores opening data when isOpened is false', () => {
        expect(
            computeEffectiveExpiry({
                ...base,
                isOpened: false,
                openedAt: '2026-08-30',
                daysAfterOpen: 3,
            })
        ).toBeNull();
    });
});

describe('date formatting', () => {
    it('shows stored dates as dd-MM-yyyy', () => {
        expect(formatDate('2026-09-02')).toBe('02-09-2026');
    });

    it('stores typed dates as yyyy-MM-dd', () => {
        expect(parseDisplayDate('02-09-2026')).toBe('2026-09-02');
    });

    it('rejects nonsense input', () => {
        expect(parseDisplayDate('32-13-2026')).toBeNull();
        expect(parseDisplayDate('hello')).toBeNull();
    });

    it('round-trips', () => {
        expect(parseDisplayDate(formatDate('2026-12-31'))).toBe('2026-12-31');
    });
});

describe('daysRemaining', () => {
    const now = new Date(2026, 7, 30);

    it('counts calendar days, not 24-hour blocks', () => {
        expect(daysRemaining('2026-09-02', now)).toBe(3);
    });

    it('returns 0 on the last good day', () => {
        expect(daysRemaining('2026-08-30', now)).toBe(0);
    });

    it('goes negative once expired', () => {
        expect(daysRemaining('2026-08-27', now)).toBe(-3);
    });

    it('returns null with no date', () => {
        expect(daysRemaining(null, now)).toBeNull();
    });

    it('is unaffected by the time of day', () => {
        const lateEvening = new Date(2026, 7, 30, 23, 59);
        expect(daysRemaining('2026-08-31', lateEvening)).toBe(1);
    });
});

describe('statusFor', () => {
    it('bands a fridge on a scale of days', () => {
        expect(statusFor(10, 'fridge')).toBe('fresh');
        expect(statusFor(3, 'fridge')).toBe('soon');
        expect(statusFor(1, 'fridge')).toBe('urgent');
        expect(statusFor(0, 'fridge')).toBe('urgent');
        expect(statusFor(-1, 'fridge')).toBe('expired');
    });

    it('bands a freezer on a scale of weeks', () => {
        expect(statusFor(60, 'freezer')).toBe('fresh');
        expect(statusFor(10, 'freezer')).toBe('soon');
        expect(statusFor(5, 'freezer')).toBe('urgent');
        expect(statusFor(-1, 'freezer')).toBe('expired');
    });

    it('reports unknown when there is no date', () => {
        expect(statusFor(null)).toBe('unknown');
    });
});

describe('formatRemaining', () => {
    it('reads naturally near the deadline', () => {
        expect(formatRemaining(0)).toBe('Last day');
        expect(formatRemaining(1)).toBe('Tomorrow');
        expect(formatRemaining(-1)).toBe('Expired yesterday');
        expect(formatRemaining(null)).toBe('No date');
    });
});