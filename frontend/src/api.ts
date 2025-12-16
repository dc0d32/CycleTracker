import { User } from 'oidc-client-ts';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const FlowVolume = {
    None: 0,
    Spotting: 1,
    Light: 2,
    Regular: 3,
    Heavy: 4
} as const;

export type FlowVolume = typeof FlowVolume[keyof typeof FlowVolume];

export interface CycleEntry {
    id?: number;
    date: string; // YYYY-MM-DD
    flow: FlowVolume;
    notes?: string;
}

export const getAuthHeader = (user: User | null): Record<string, string> => {
    return user && user.access_token ? { Authorization: `Bearer ${user.access_token}` } : {};
};

export const fetchEntries = async (user: User, year?: number) => {
    const url = year ? `${API_URL}/cycle?year=${year}` : `${API_URL}/cycle`;
    const res = await fetch(url, {
        headers: getAuthHeader(user)
    });
    if (!res.ok) throw new Error('Failed to fetch entries');
    return res.json() as Promise<CycleEntry[]>;
};

export const upsertEntry = async (user: User, entry: CycleEntry) => {
    const res = await fetch(`${API_URL}/cycle`, {
        method: 'POST',
        headers: {
            ...getAuthHeader(user),
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(entry)
    });
    if (!res.ok) throw new Error('Failed to save entry');
};

export const fetchPredictions = async (user: User) => {
    const res = await fetch(`${API_URL}/cycle/predictions`, {
        headers: getAuthHeader(user)
    });
    if (!res.ok) throw new Error('Failed to fetch predictions');
    return res.json() as Promise<string[]>; // Array of date strings
};
