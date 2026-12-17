/**
 * File counters for RaceResult Web API.
 * `file/modjobids` returns `ModJobID;ModJobIDSettings`.
 */

export class FileApi {
  constructor(private eventApi: any) {}

  async modJobId(): Promise<number> {
    const response = await this.eventApi.get('file/modjobid');
    const value = Number(response);
    if (!Number.isInteger(value)) {
      throw new Error('Invalid response format for ModJobID');
    }
    return value;
  }

  async modJobIds(): Promise<[number, number]> {
    const response = await this.eventApi.get('file/modjobids');
    const parts = String(response).split(';');
    if (parts.length !== 2) {
      throw new Error('Invalid response format for ModJobIDs');
    }
    const modJobId = Number(parts[0]);
    const modJobIdSettings = Number(parts[1]);
    if (!Number.isInteger(modJobId) || !Number.isInteger(modJobIdSettings)) {
      throw new Error('Invalid response format for ModJobIDs');
    }
    return [modJobId, modJobIdSettings];
  }
}
