import { DataApi } from './data';
import { FileApi } from './file';
import { ParticipantsApi } from './participants';
import { PublicApi } from './public';
import { RankingsApi } from './rankings';
import { RawDataRulesApi } from './rawdatarules';
import { ResultsApi } from './results';
import { SettingsApi } from './settings';
import { TeamScoresApi } from './teamscores';
import { WebHooksApi } from './webhooks';
import { EventApi } from './event';

describe('RaceResult endpoint contracts', () => {
  const recording = (response?: unknown) => {
    const calls: unknown[][] = [];
    return {
      calls,
      get: jest.fn(async (cmd: string, params?: Record<string, unknown>) => {
        calls.push(['get', cmd, params]);
        return response;
      }),
      post: jest.fn(async (cmd: string, params: unknown, data: unknown) => {
        calls.push(['post', cmd, params, data]);
        return response;
      }),
    };
  };

  it.each([false, true])('creates blanks with skipExcluded=%s', async skipExcluded => {
    const eventApi = recording();
    await new ParticipantsApi(eventApi).createBlanks(10, 20, 3, skipExcluded);
    expect(eventApi.calls).toEqual([
      ['get', 'part/createblanks', { from: 10, to: 20, contest: 3, skipExcluded }],
    ]);
    expect(eventApi.calls.map(call => call[1])).not.toContain('part/clearbankinformation');
  });

  it.each([undefined, 2])('creates an event with copyMode=%s', async copyMode => {
    const api = { get: jest.fn().mockResolvedValue(123) };
    const date = new Date('2026-01-01T12:00:00Z');
    const options = { name: 'Test', date, country: 756, copyOf: 8, templateID: 7, mode: 4, laps: 3 };
    const result = await new PublicApi(api).createEvent(
      copyMode === undefined ? options : { ...options, copyMode }
    );
    expect(result).toBe('123');
    expect(api.get.mock.calls).toEqual([
      ['', 'public/createevent', { ...options, date: date.toISOString(), copymode: copyMode ?? 0 }],
    ]);
  });

  it('reads settings with name or names', async () => {
    const eventApi = recording({ EventName: 'Janteloppet', EventDate: '2026-01-01' });
    const settings = new SettingsApi(eventApi);

    await expect(settings.get()).resolves.toEqual({});
    await settings.get('EventName');
    await settings.get('EventName', 'EventDate');
    await settings.getValue('EventName');
    eventApi.get.mockImplementationOnce(async (cmd: string, params?: Record<string, unknown>) => {
      eventApi.calls.push(['get', cmd, params]);
      return ['EventName', 'EventDate'];
    });
    await expect(settings.namesByPrefix('Event')).resolves.toEqual(['EventName', 'EventDate']);

    expect(eventApi.calls[0]).toEqual(['get', 'settings/getsettings', { name: 'EventName' }]);
    expect(eventApi.calls[1]).toEqual([
      'get',
      'settings/getsettings',
      { names: 'EventName,EventDate' },
    ]);
    expect(eventApi.calls[2][2]).toEqual({ name: 'EventName' });
    expect(eventApi.calls[3]).toEqual(['get', 'settings/settingnamesbyprefix', { prefix: 'Event' }]);
  });

  it('always sends raw data rule ids', async () => {
    const rule = {
      ID: 4,
      ResultID: 9,
      ContestID: 1,
      Mode: 1,
      N: 3,
      Min: 0,
      MinOffset: 0,
      Max: 0,
      MaxOffset: 0,
      Ref: 0,
      RefOffset: 0,
    };
    const eventApi = recording([rule]);

    await expect(new RawDataRulesApi(eventApi).get(0, 0)).resolves.toEqual([rule]);
    expect(eventApi.calls).toEqual([['get', 'rawdatarules/get', { id: 0, resultID: 0 }]]);
  });

  it('splits file/modjobids', async () => {
    const eventApi = recording('33194;33192');

    await expect(new FileApi(eventApi).modJobIds()).resolves.toEqual([33194, 33192]);
    expect(eventApi.calls).toEqual([['get', 'file/modjobids', undefined]]);
  });

  it('keeps the created and modified data/list filter', async () => {
    const eventApi = recording([[322, 1, 1766000000, 1766000100]]);
    const rows = await new DataApi(eventApi).list(
      ['ID', 'Contest', 'Created', 'Modified'],
      '(date("unix";[Created])>=1766000000) OR (date("unix";[Modified])>=1766000000)'
    );

    expect(rows[0][0]).toBe(322);
    const params = eventApi.calls[0][2] as Record<string, string>;
    expect(eventApi.calls[0][1]).toBe('data/list');
    expect(params.fields).toBe('["ID","Contest","Created","Modified"]');
    expect(params.filter).toContain('Modified');
    expect(params.listformat).toBe('jSON');
  });

  it('deletes a webhook by id', async () => {
    const eventApi = recording(undefined);

    await new WebHooksApi(eventApi).delete(7);
    expect(eventApi.calls).toEqual([['get', 'webhooks/delete', { id: 7 }]]);
  });

  it('posts multi-request names unchanged', async () => {
    const api = {
      post: jest.fn(async () => ({ Contests: [], Settings: {} })),
    };
    const eventApi = new EventApi('437710', api);

    const result = await eventApi.multiRequest([
      'Contests',
      'Splits',
      'TimingPoints',
      'Fields',
      'Settings',
    ]);

    expect(api.post).toHaveBeenCalledWith(
      '437710',
      'multirequest',
      undefined,
      ['Contests', 'Splits', 'TimingPoints', 'Fields', 'Settings'],
      'application/json'
    );
    expect(result.Contests).toEqual([]);
  });

  it('reads ranking, result and team score catalogs', async () => {
    const eventApi = recording([{ ID: 1 }]);

    await new RankingsApi(eventApi).get();
    await new ResultsApi(eventApi).get();
    await new TeamScoresApi(eventApi).get();

    expect(eventApi.calls.map(call => call[1])).toEqual(['ranks/get', 'results/get', 'teamscores/get']);
    expect(eventApi.calls[1][2]).toEqual({
      name: '',
      onlyFormulas: false,
      onlyNoFormulas: false,
    });
  });
});
