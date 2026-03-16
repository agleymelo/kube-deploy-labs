import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  checkHealth(): string {
    console.log('Health check...');
    return 'OK!';
  }

  async checkReady(): Promise<string> {
    console.log('Ready check...');

    try {
      await this.dataSource.query('SELECT 1');
      return 'OK!';
    } catch (error) {
      console.error('Database not ready', error);
      throw new ServiceUnavailableException('Database not ready');
    }
  }
}
