/**
 * Raw data rule reads. Zero IDs are sent, matching the official Go client.
 */

export interface RawDataRule {
  ID: number;
  ResultID: number;
  ContestID: number;
  Mode: number;
  N: number;
  Min: number;
  MinOffset: number;
  Max: number;
  MaxOffset: number;
  Ref: number;
  RefOffset: number;
}

export class RawDataRulesApi {
  constructor(private eventApi: any) {}

  async get(id = 0, resultID = 0): Promise<RawDataRule[]> {
    const response = await this.eventApi.get('rawdatarules/get', { id, resultID });
    if (!Array.isArray(response)) {
      throw new Error('rawdatarules/get did not return a list');
    }
    return response;
  }
}
