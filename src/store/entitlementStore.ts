import { create } from 'zustand';

export interface EntitlementState {
  isPro: boolean;
}

/** Stub until the Microsoft Store licence check lands (docs/spec/07). */
export const useEntitlementStore = create<EntitlementState>()(() => ({ isPro: false }));
