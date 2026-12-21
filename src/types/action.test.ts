import { describe, expect, it } from 'vitest';
import { unwrapQueryResult } from './action';

describe('unwrapQueryResult', () => {
    it('returns data from a successful query', () => {
        expect(unwrapQueryResult({ success: true, data: [] })).toEqual([]);
    });

    it('throws the query error message for a failed query', () => {
        expect(() =>
            unwrapQueryResult({
                success: false,
                error: { message: 'Could not load events.', code: 'PGRST000' },
            }),
        ).toThrow('Could not load events.');
    });
});
