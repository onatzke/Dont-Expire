import {
    addDays,
    differenceInCalendarDays,
    format,
    isValid,
    parse,
    parseISO,
} from 'date-fns';
import type { ContainerType, ExpiryStatus, Product } from './types';

const STORAGE_FORMAT = 'yyyy-MM-dd';
const DISPLAY_FORMAT = 'dd-MM-yyyy';

export function toDateKey(date: Date): string {
    return format(date, STORAGE_FORMAT);
}

export function fromDateKey(key: string): Date {
    return parseISO(key);
}

export function today(): string {
    return toDateKey(new Date());
}

export function formatDate(key: string | null): string {
    if (!key) return '';
    return format(parseISO(key), DISPLAY_FORMAT);
}

export function parseDisplayDate(input: string): string | null {
    const parsed = parse(input.trim(), DISPLAY_FORMAT, new Date());
    return isValid(parsed) ? toDateKey(parsed) : null;
}

type ExpiryInput = Pick<
    Product,
    'expiryDate' | 'isOpened' | 'openedAt' | 'daysAfterOpen'
>;

export function computeEffectiveExpiry(p: ExpiryInput): string | null {
    const candidates: string[] = [];

    if (p.expiryDate) {
        candidates.push(p.expiryDate);
    }

    if (p.isOpened && p.openedAt && p.daysAfterOpen !== null) {
        candidates.push(toDateKey(addDays(parseISO(p.openedAt), p.daysAfterOpen)));
    }

    if (candidates.length === 0) {
        return null;
    }

    return candidates.sort()[0];
}

export function daysRemaining(
    effectiveExpiry: string | null,
    now: Date = new Date()
): number | null {
    if (!effectiveExpiry) {
        return null;
    }
    return differenceInCalendarDays(parseISO(effectiveExpiry), now);
}

const thresholds: Record<ContainerType, { urgent: number; soon: number }> = {
    fridge: { urgent: 1, soon: 3 },
    freezer: { urgent: 7, soon: 30 },
};

export function statusFor(
    days: number | null,
    containerType: ContainerType = 'fridge'
): ExpiryStatus {
    if (days === null) return 'unknown';

    const t = thresholds[containerType];
    if (days < 0) return 'expired';
    if (days <= t.urgent) return 'urgent';
    if (days <= t.soon) return 'soon';
    return 'fresh';
}

export function formatRemaining(days: number | null): string {
    if (days === null) return 'No date';

    if (days < 0) {
        const overdue = Math.abs(days);
        if (overdue === 1) return 'Expired yesterday';
        return `Expired ${overdue} days ago`;
    }

    if (days === 0) return 'Last day';
    if (days === 1) return 'Tomorrow';
    if (days < 14) return `${days} days`;
    if (days < 60) return `${Math.round(days / 7)} weeks`;
    return `${Math.round(days / 30)} months`;
}

export function sortKey(effectiveExpiry: string | null): string {
    return effectiveExpiry ?? '9999-12-31';
}