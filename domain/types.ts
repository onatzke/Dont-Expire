export type ContainerType = 'fridge' | 'freezer';

export type Container = {
    id: number;
    name: string;
    type: ContainerType;
    createdAt: string;
};

export type Product = {
    id: number;
    containerId: number;
    name: string | null;
    photoUri: string | null;
    addedAt: string;
    expiryDate: string | null;
    isOpened: boolean;
    openedAt: string | null;
    daysAfterOpen: number | null;
    effectiveExpiry: string | null;
};


export type ProductDraft = Omit<Product, 'id' | 'effectiveExpiry'>;


export type ExpiryStatus = 'fresh' | 'soon' | 'urgent' | 'expired' | 'unknown';