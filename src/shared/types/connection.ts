import type { Brand } from '@/shared/types/brand';

/**
 * Values that identify the other phone. Each one is a plain string or number at
 * runtime. The brand means a parser has checked it, so a function that takes an
 * `IpAddress` can never receive unchecked user text, or a room code by mistake.
 */
export type IpAddress = Brand<string, 'IpAddress'>;
export type Port = Brand<number, 'Port'>;
export type RoomId = Brand<string, 'RoomId'>;
