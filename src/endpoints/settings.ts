/**
 * Settings reads for RaceResult Web API.
 * One name uses `name`; several names use comma-separated `names`.
 */

export class SettingsApi {
  constructor(private eventApi: any) {}

  async get(...names: string[]): Promise<Record<string, any>> {
    if (names.length === 0) {
      return {};
    }
    const params = names.length === 1 ? { name: names[0] } : { names: names.join(',') };
    const response = await this.eventApi.get('settings/getsettings', params);
    if (response === null || typeof response !== 'object' || Array.isArray(response)) {
      throw new Error('settings/getsettings did not return an object');
    }
    return response;
  }

  async getValue(name: string): Promise<any> {
    const values = await this.get(name);
    return values[name];
  }

  async namesByPrefix(prefix: string): Promise<string[]> {
    const response = await this.eventApi.get('settings/settingnamesbyprefix', { prefix });
    if (!Array.isArray(response)) {
      throw new Error('settings/settingnamesbyprefix did not return a list');
    }
    return response.map(name => String(name));
  }
}
